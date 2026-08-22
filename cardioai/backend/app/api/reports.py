"""
CardioAI — PDF Report Generation
Generates a fully-formatted clinical ECG analysis PDF using reportlab.
"""

import io
import json
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import AnalysisResult, Patient, ECGRecord
from app.api.auth import get_current_user, User

# ── reportlab imports ──────────────────────────────────────────────────────────
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether,
)
from reportlab.platypus.flowables import Flowable
from reportlab.graphics.shapes import Drawing, Rect, String, Line
from reportlab.graphics import renderPDF

logger = logging.getLogger("cardioai")

router = APIRouter()

# ── Colour palette ─────────────────────────────────────────────────────────────

BRAND_INDIGO  = colors.HexColor("#6366f1")
BRAND_VIOLET  = colors.HexColor("#8b5cf6")
BRAND_EMERALD = colors.HexColor("#10b981")
BRAND_AMBER   = colors.HexColor("#f59e0b")
BRAND_RED     = colors.HexColor("#ef4444")
BRAND_PINK    = colors.HexColor("#ec4899")
SURFACE_900   = colors.HexColor("#0f172a")
SURFACE_700   = colors.HexColor("#334155")
SURFACE_500   = colors.HexColor("#64748b")
SURFACE_200   = colors.HexColor("#e2e8f0")
SURFACE_100   = colors.HexColor("#f1f5f9")
WHITE         = colors.white

RISK_COLOR_MAP = {
    "low":      BRAND_EMERALD,
    "moderate": BRAND_AMBER,
    "high":     BRAND_RED,
    "critical": colors.HexColor("#991b1b"),
}

CLASS_COLOR_MAP = {
    "Normal": BRAND_EMERALD,
    "APC":    BRAND_AMBER,
    "PVC":    BRAND_RED,
    "Fusion": BRAND_PINK,
    "LBBB":   colors.HexColor("#3b82f6"),
    "RBBB":   BRAND_INDIGO,
}

# ── Custom flowables ───────────────────────────────────────────────────────────

class HeaderBanner(Flowable):
    """Full-width gradient header with logo text."""

    def __init__(self, width, height=60):
        super().__init__()
        self.width = width
        self.height = height

    def draw(self):
        c = self.canv
        # Gradient background (approximated with two rects)
        c.setFillColor(BRAND_INDIGO)
        c.rect(0, 0, self.width, self.height, fill=True, stroke=False)
        # Accent strip
        c.setFillColor(BRAND_VIOLET)
        c.rect(self.width * 0.65, 0, self.width * 0.35, self.height, fill=True, stroke=False)

        # Logo text
        c.setFillColor(WHITE)
        c.setFont("Helvetica-Bold", 20)
        c.drawString(18, self.height - 32, "CardioAI")
        c.setFont("Helvetica", 10)
        c.drawString(18, self.height - 46, "Clinical ECG Analysis Platform")

        # Right: report label
        c.setFont("Helvetica-Bold", 11)
        c.drawRightString(self.width - 18, self.height - 28, "ECG ANALYSIS REPORT")
        c.setFont("Helvetica", 8)
        c.drawRightString(self.width - 18, self.height - 41,
                          f"Generated: {datetime.now(timezone.utc).strftime('%d %b %Y  %H:%M UTC')}")


class SectionTitle(Flowable):
    """Coloured left-border section heading."""

    def __init__(self, text, width):
        super().__init__()
        self.text = text
        self.width = width
        self.height = 24

    def draw(self):
        c = self.canv
        c.setFillColor(BRAND_INDIGO)
        c.rect(0, 2, 3, self.height - 4, fill=True, stroke=False)
        c.setFillColor(SURFACE_100)
        c.rect(0, 0, self.width, self.height, fill=True, stroke=False)
        c.setFillColor(SURFACE_900)
        c.setFont("Helvetica-Bold", 10)
        c.drawString(9, 7, self.text.upper())


class ConfidenceBar(Flowable):
    """Horizontal progress bar for confidence percentage."""

    def __init__(self, confidence: float, color, width=200, height=14):
        super().__init__()
        self.confidence = confidence
        self.color = color
        self.width = width
        self.height = height

    def draw(self):
        c = self.canv
        # Background track
        c.setFillColor(SURFACE_200)
        c.roundRect(0, 2, self.width, self.height - 4, 3, fill=True, stroke=False)
        # Fill
        fill_w = max(6, self.width * self.confidence)
        c.setFillColor(self.color)
        c.roundRect(0, 2, fill_w, self.height - 4, 3, fill=True, stroke=False)
        # Label
        c.setFillColor(WHITE)
        c.setFont("Helvetica-Bold", 7)
        label = f"{self.confidence * 100:.1f}%"
        c.drawCentredString(fill_w / 2, 4, label)


# ── Style helpers ──────────────────────────────────────────────────────────────

def _styles():
    base = getSampleStyleSheet()
    normal = ParagraphStyle(
        "Normal2", parent=base["Normal"],
        fontSize=9, leading=13, textColor=SURFACE_700,
    )
    small = ParagraphStyle(
        "Small", parent=base["Normal"],
        fontSize=8, leading=11, textColor=SURFACE_500,
    )
    label = ParagraphStyle(
        "Label", parent=base["Normal"],
        fontSize=7, leading=10, textColor=SURFACE_500,
        fontName="Helvetica-Bold",
    )
    disclaimer = ParagraphStyle(
        "Disclaimer", parent=base["Normal"],
        fontSize=7.5, leading=11, textColor=SURFACE_500,
        alignment=TA_CENTER,
    )
    return normal, small, label, disclaimer


# ── PDF builder ────────────────────────────────────────────────────────────────

def build_report_pdf(analysis: AnalysisResult, patient: Patient | None, record: ECGRecord | None) -> bytes:
    buf = io.BytesIO()
    PAGE_W, PAGE_H = A4
    MARGIN = 18 * mm
    CONTENT_W = PAGE_W - 2 * MARGIN

    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=MARGIN, rightMargin=MARGIN,
        topMargin=MARGIN, bottomMargin=MARGIN,
        title=f"CardioAI Report — {analysis.id[:8].upper()}",
        author="CardioAI Platform",
    )

    normal, small, label_style, disclaimer_style = _styles()
    story = []

    # ── Header ────────────────────────────────────────────────────
    story.append(HeaderBanner(CONTENT_W))
    story.append(Spacer(1, 10))

    # ── Report metadata table ─────────────────────────────────────
    analyzed_dt = analysis.analyzed_at.strftime("%d %b %Y, %H:%M UTC") if analysis.analyzed_at else "—"
    meta_data = [
        ["Report ID",  analysis.id[:8].upper(),     "Analysis Date", analyzed_dt],
        ["Model",      f"{analysis.model_name or 'CardioAI CNN-LSTM'} ({analysis.model_version or 'v1.0'})",
         "Record ID",  record.id[:8].upper() if record else "—"],
    ]
    meta_table = Table(meta_data, colWidths=[CONTENT_W * 0.18, CONTENT_W * 0.32, CONTENT_W * 0.18, CONTENT_W * 0.32])
    meta_table.setStyle(TableStyle([
        ("FONTNAME",    (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE",    (0, 0), (-1, -1), 8),
        ("FONTNAME",    (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME",    (2, 0), (2, -1), "Helvetica-Bold"),
        ("TEXTCOLOR",   (0, 0), (-1, -1), SURFACE_700),
        ("TEXTCOLOR",   (0, 0), (0, -1), SURFACE_500),
        ("TEXTCOLOR",   (2, 0), (2, -1), SURFACE_500),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [SURFACE_100, WHITE]),
        ("GRID",        (0, 0), (-1, -1), 0.25, SURFACE_200),
        ("TOPPADDING",  (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    # ── Patient information ────────────────────────────────────────
    story.append(SectionTitle("Patient Information", CONTENT_W))
    story.append(Spacer(1, 5))

    if patient:
        pat_data = [
            ["Patient ID", patient.patient_id,
             "Age",        f"{patient.age} years" if patient.age else "—",
             "Sex",        patient.sex or "—"],
            ["Notes", patient.notes or "No clinical notes recorded", "", "", "", ""],
        ]
        col_w = CONTENT_W / 6
        pat_table = Table(pat_data, colWidths=[col_w * 1.2, col_w * 1.5, col_w * 0.7, col_w, col_w * 0.7, col_w * 0.9])
        pat_table.setStyle(TableStyle([
            ("FONTNAME",    (0, 0), (-1, -1), "Helvetica"),
            ("FONTSIZE",    (0, 0), (-1, -1), 8),
            ("FONTNAME",    (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME",    (2, 0), (2, -1), "Helvetica-Bold"),
            ("FONTNAME",    (4, 0), (4, -1), "Helvetica-Bold"),
            ("TEXTCOLOR",   (0, 0), (-1, -1), SURFACE_700),
            ("TEXTCOLOR",   (0, 0), (0, -1), SURFACE_500),
            ("TEXTCOLOR",   (2, 0), (2, -1), SURFACE_500),
            ("TEXTCOLOR",   (4, 0), (4, -1), SURFACE_500),
            ("SPAN",        (1, 1), (5, 1)),
            ("GRID",        (0, 0), (-1, -1), 0.25, SURFACE_200),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [SURFACE_100, WHITE]),
            ("TOPPADDING",  (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ]))
        story.append(pat_table)
    else:
        story.append(Paragraph("No patient linked to this analysis.", small))
    story.append(Spacer(1, 14))

    # ── AI Diagnosis ──────────────────────────────────────────────
    story.append(SectionTitle("AI Diagnosis", CONTENT_W))
    story.append(Spacer(1, 5))

    risk_level   = (analysis.risk_level or "low").lower()
    pred_class   = analysis.predicted_class or "N/A"
    confidence   = analysis.confidence or 0.0
    risk_color   = RISK_COLOR_MAP.get(risk_level, BRAND_INDIGO)
    class_color  = CLASS_COLOR_MAP.get(pred_class, BRAND_INDIGO)

    # Parse probabilities JSON
    probs: dict = {}
    try:
        raw = json.loads(analysis.probabilities_json or "{}")
        if isinstance(raw, list):
            for item in raw:
                if isinstance(item, dict) and "label" in item and "probability" in item:
                    probs[item["label"]] = item["probability"]
        elif isinstance(raw, dict):
            probs = raw
    except Exception:
        pass

    # Left: diagnosis box | Right: confidence bar + probabilities
    diag_inner = [
        [
            Paragraph(f'<b><font size="22" color="#{class_color.hexval()[2:]}">{pred_class}</font></b>', normal),
            Paragraph(f'Risk Level: <b><font color="#{risk_color.hexval()[2:]}">{risk_level.capitalize()}</font></b>', normal),
        ],
    ]
    diag_box = Table(diag_inner, colWidths=[CONTENT_W * 0.25, CONTENT_W * 0.25])
    diag_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE_100),
        ("GRID",       (0, 0), (-1, -1), 0.25, SURFACE_200),
        ("TOPPADDING", (0, 0), (-1, -1), 12),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("VALIGN",     (0, 0), (-1, -1), "MIDDLE"),
    ]))

    # Probability breakdown
    prob_rows = [[Paragraph("<b>Class</b>", label_style), Paragraph("<b>Probability</b>", label_style)]]
    for cls, prob in sorted(probs.items(), key=lambda x: -x[1]):
        bar_color = CLASS_COLOR_MAP.get(cls, BRAND_INDIGO)
        prob_rows.append([
            Paragraph(cls, small),
            ConfidenceBar(prob, bar_color, width=CONTENT_W * 0.38, height=14),
        ])

    if prob_rows:
        prob_table = Table(prob_rows, colWidths=[CONTENT_W * 0.1, CONTENT_W * 0.4])
        prob_table.setStyle(TableStyle([
            ("FONTNAME",  (0, 0), (-1, -1), "Helvetica"),
            ("FONTSIZE",  (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("VALIGN",    (0, 0), (-1, -1), "MIDDLE"),
        ]))
    else:
        prob_table = Paragraph("No probability data available.", small)

    combined = Table(
        [[diag_box, Spacer(1, 1), prob_table]],
        colWidths=[CONTENT_W * 0.52, 6, CONTENT_W * 0.48 - 6],
    )
    combined.setStyle(TableStyle([
        ("VALIGN",    (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
    ]))
    story.append(combined)
    story.append(Spacer(1, 14))

    # ── AI Summary ────────────────────────────────────────────────
    if analysis.ai_summary:
        story.append(SectionTitle("AI Clinical Summary", CONTENT_W))
        story.append(Spacer(1, 5))
        summary_para = Paragraph(analysis.ai_summary, normal)
        summary_box = Table([[summary_para]], colWidths=[CONTENT_W])
        summary_box.setStyle(TableStyle([
            ("BACKGROUND",    (0, 0), (-1, -1), SURFACE_100),
            ("GRID",          (0, 0), (-1, -1), 0.25, SURFACE_200),
            ("TOPPADDING",    (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ("LEFTPADDING",   (0, 0), (-1, -1), 12),
            ("RIGHTPADDING",  (0, 0), (-1, -1), 12),
        ]))
        story.append(summary_box)
        story.append(Spacer(1, 14))

    # ── Signal characteristics ─────────────────────────────────────
    story.append(SectionTitle("Signal Characteristics", CONTENT_W))
    story.append(Spacer(1, 5))

    def fmt_interval(val, unit="ms"):
        return f"{val} {unit}" if val else "—"

    sig_data = [
        ["Parameter", "Value", "Normal Range", "Status"],
        ["Heart Rate", fmt_interval(analysis.heart_rate_bpm, "bpm"), "60–100 bpm",
         "Normal" if analysis.heart_rate_bpm and 60 <= analysis.heart_rate_bpm <= 100 else ("High" if analysis.heart_rate_bpm and analysis.heart_rate_bpm > 100 else "Low" if analysis.heart_rate_bpm else "—")],
        ["RR Interval",  fmt_interval(analysis.rr_interval_ms),  "600–1000 ms", "—"],
        ["PR Interval",  fmt_interval(analysis.pr_interval_ms),  "120–200 ms",
         "Normal" if analysis.pr_interval_ms and 120 <= analysis.pr_interval_ms <= 200 else ("Prolonged" if analysis.pr_interval_ms and analysis.pr_interval_ms > 200 else ("Short" if analysis.pr_interval_ms else "—"))],
        ["QRS Duration", fmt_interval(analysis.qrs_duration_ms), "60–100 ms",
         "Normal" if analysis.qrs_duration_ms and 60 <= analysis.qrs_duration_ms <= 100 else ("Wide" if analysis.qrs_duration_ms and analysis.qrs_duration_ms > 100 else "—")],
        ["QT Interval",  fmt_interval(analysis.qt_interval_ms),  "350–440 ms", "—"],
        ["QTc Interval", fmt_interval(analysis.qtc_interval_ms), "< 440 ms",
         "Normal" if analysis.qtc_interval_ms and analysis.qtc_interval_ms < 440 else ("Prolonged" if analysis.qtc_interval_ms else "—")],
        ["Signal SNR",   fmt_interval(analysis.snr_db, "dB"),    "> 20 dB", "—"],
    ]

    col_w_sig = CONTENT_W / 4
    sig_table = Table(sig_data, colWidths=[col_w_sig * 1.2, col_w_sig * 0.9, col_w_sig, col_w_sig * 0.9])
    sig_table.setStyle(TableStyle([
        # Header row
        ("BACKGROUND",    (0, 0), (-1, 0), BRAND_INDIGO),
        ("TEXTCOLOR",     (0, 0), (-1, 0), WHITE),
        ("FONTNAME",      (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE",      (0, 0), (-1, -1), 8),
        ("FONTNAME",      (0, 1), (0, -1), "Helvetica-Bold"),
        ("TEXTCOLOR",     (0, 1), (0, -1), SURFACE_700),
        ("TEXTCOLOR",     (1, 1), (-1, -1), SURFACE_700),
        ("ROWBACKGROUNDS",(0, 1), (-1, -1), [WHITE, SURFACE_100]),
        ("GRID",          (0, 0), (-1, -1), 0.25, SURFACE_200),
        ("TOPPADDING",    (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING",   (0, 0), (-1, -1), 8),
        ("ALIGN",         (1, 0), (-1, -1), "CENTER"),
    ]))
    story.append(sig_table)
    story.append(Spacer(1, 14))

    # ── ECG Record info ────────────────────────────────────────────
    if record:
        story.append(SectionTitle("ECG Recording Details", CONTENT_W))
        story.append(Spacer(1, 5))
        rec_data = [
            ["Filename",        record.filename,
             "Sampling Rate",   f"{record.sampling_rate} Hz"],
            ["Duration",        f"{record.duration_seconds:.1f} s",
             "Channels",        str(record.n_channels)],
            ["Signal Quality",  (record.signal_quality or "—").capitalize(),
             "Upload Date",     record.uploaded_at.strftime("%d %b %Y") if record.uploaded_at else "—"],
        ]
        col_w_r = CONTENT_W / 4
        rec_table = Table(rec_data, colWidths=[col_w_r * 1.1, col_w_r * 1.4, col_w_r * 0.9, col_w_r * 0.6])
        rec_table.setStyle(TableStyle([
            ("FONTNAME",    (0, 0), (-1, -1), "Helvetica"),
            ("FONTSIZE",    (0, 0), (-1, -1), 8),
            ("FONTNAME",    (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME",    (2, 0), (2, -1), "Helvetica-Bold"),
            ("TEXTCOLOR",   (0, 0), (-1, -1), SURFACE_700),
            ("TEXTCOLOR",   (0, 0), (0, -1), SURFACE_500),
            ("TEXTCOLOR",   (2, 0), (2, -1), SURFACE_500),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [SURFACE_100, WHITE]),
            ("GRID",        (0, 0), (-1, -1), 0.25, SURFACE_200),
            ("TOPPADDING",  (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ]))
        story.append(rec_table)
        story.append(Spacer(1, 14))

    # ── Preprocessing steps ────────────────────────────────────────
    if analysis.preprocessing_steps_json:
        try:
            steps = json.loads(analysis.preprocessing_steps_json)
            if steps:
                story.append(SectionTitle("Preprocessing Pipeline", CONTENT_W))
                story.append(Spacer(1, 5))
                step_rows = [["#", "Step", "Details"]]
                for i, s in enumerate(steps, 1):
                    if isinstance(s, dict):
                        step_rows.append([str(i), s.get("step", ""), s.get("detail", "")])
                    else:
                        step_rows.append([str(i), str(s), ""])
                col_w_p = CONTENT_W / 10
                step_table = Table(step_rows, colWidths=[col_w_p, col_w_p * 3.5, col_w_p * 5.5])
                step_table.setStyle(TableStyle([
                    ("BACKGROUND",    (0, 0), (-1, 0), BRAND_INDIGO),
                    ("TEXTCOLOR",     (0, 0), (-1, 0), WHITE),
                    ("FONTNAME",      (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE",      (0, 0), (-1, -1), 8),
                    ("ROWBACKGROUNDS",(0, 1), (-1, -1), [WHITE, SURFACE_100]),
                    ("GRID",          (0, 0), (-1, -1), 0.25, SURFACE_200),
                    ("TOPPADDING",    (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                    ("LEFTPADDING",   (0, 0), (-1, -1), 8),
                    ("TEXTCOLOR",     (0, 1), (-1, -1), SURFACE_700),
                ]))
                story.append(step_table)
                story.append(Spacer(1, 14))
        except Exception:
            pass

    # ── Disclaimer ─────────────────────────────────────────────────
    story.append(HRFlowable(width=CONTENT_W, color=SURFACE_200))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "⚠  CLINICAL DISCLAIMER — This report is generated by an AI system for informational purposes only. "
        "It must not be used as a sole basis for clinical diagnosis or treatment decisions. "
        "Please consult a qualified cardiologist for professional interpretation.",
        disclaimer_style,
    ))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        f"CardioAI Platform  ·  Report generated {datetime.now(timezone.utc).strftime('%d %b %Y %H:%M UTC')}  ·  v1.0",
        disclaimer_style,
    ))

    doc.build(story)
    return buf.getvalue()


# ── API endpoints ──────────────────────────────────────────────────────────────

@router.get("/{id}/pdf", summary="Download ECG analysis report as PDF")
async def download_report_pdf(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Stream a fully-formatted clinical PDF report for the given analysis ID.
    """
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    patient = None
    if analysis.patient_id:
        patient = db.query(Patient).filter(Patient.id == analysis.patient_id).first()

    record = None
    if analysis.ecg_record_id:
        record = db.query(ECGRecord).filter(ECGRecord.id == analysis.ecg_record_id).first()

    try:
        pdf_bytes = build_report_pdf(analysis, patient, record)
    except Exception as e:
        logger.exception(f"PDF generation failed for analysis {id}: {e}")
        raise HTTPException(status_code=500, detail="PDF generation failed")

    filename = f"cardioai_report_{id[:8]}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/{id}/meta", summary="Get report metadata")
async def get_report_meta(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns report metadata without generating the PDF."""
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    patient_label = "No patient linked"
    if analysis.patient_id:
        patient = db.query(Patient).filter(Patient.id == analysis.patient_id).first()
        if patient:
            patient_label = patient.patient_id

    return {
        "analysis_id":   analysis.id,
        "patient_label": patient_label,
        "predicted_class": analysis.predicted_class,
        "confidence":    analysis.confidence,
        "risk_level":    analysis.risk_level,
        "analyzed_at":   analysis.analyzed_at.isoformat() if analysis.analyzed_at else None,
        "model_version": analysis.model_version,
        "download_url":  f"/api/v1/reports/{analysis.id}/pdf",
    }
