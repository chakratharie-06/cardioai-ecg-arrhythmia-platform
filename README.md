# CardioAI — AI-Powered ECG Intelligence & Arrhythmia Detection Platform

CardioAI is a clinical decision-support and research platform designed to automate and accelerate ECG signal analysis. Powered by a deep learning CNN-LSTM hybrid architecture, the platform filters, segments, and classifies ambulatory ECG waveforms across 6 rhythm types.

Additionally, CardioAI provides clinicians with a visual dashboard, demographic patient logs, automated PDF reporting, and an interactive digital caliper tool to manually verify waveform intervals (PR, QRS, QT) and amplitudes (mV).

---

## 🚀 Key Features

* **Deep Learning Inference:** Automated heartbeat classification trained on the **MIT-BIH Arrhythmia Database**, predicting:
  * *Normal Sinus Rhythm (N)*
  * *Left Bundle Branch Block (LBBB)*
  * *Right Bundle Branch Block (RBBB)*
  * *Atrial Premature Contractions (APC)*
  * *Premature Ventricular Contractions (PVC)*
  * *Fusion Beats (F)*
* **Interactive Waveform Canvas:** A high-frequency render canvas showing Lead II ECG signals.
* **Digital Caliper Tool:** Interactive measurement ruler to click-and-drag and measure horizontal time intervals (ms), vertical voltage (mV), and beat-to-beat heart rate (BPM).
* **Clinical PDF Generator:** On-demand professional clinical reports constructed using ReportLab.
* **Responsive 3D Hero UI:** A dark-themed dashboard featuring an animated perspective-projected ECG mesh.

---

## 🛠️ Architecture & Tech Stack

* **Frontend:** React (TypeScript), Vite, TailwindCSS, Lucide-React, Recharts.
* **Backend:** FastAPI (Python), SQLAlchemy ORM, Uvicorn, SQLite.
* **Machine Learning:** TensorFlow/Keras (1D-CNN + LSTM Sequence Ensemble), SciPy (Signal processing).
* **Containerization:** Docker & Docker Compose.

---

## 📦 Getting Started & Deployment

CardioAI is fully containerized. You can run the entire stack (React frontend, FastAPI backend, SQLite database, and ML models) with a single command.

### Prerequisites
Make sure you have **Docker** and **Docker Desktop** installed on your system.

### One-Command Launch
1. Clone this repository and navigate to the project root:
   ```bash
   cd cardioai
   ```
2. Build and start the container orchestrator:
   ```bash
   docker compose up --build -d
   ```
3. Access the platform services:
   * **React Web App:** [http://localhost:5173](http://localhost:5173)
   * **FastAPI Docs (Swagger UI):** [http://localhost:8000/docs](http://localhost:8000/docs)

---

## ⚙️ Development Commands (Local Execution)

If you wish to run the development servers locally without Docker:

### 1. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 📄 Medical Disclaimer
*CardioAI is an AI-assisted clinical decision-support and research prototype. It is not intended to replace professional medical diagnosis, advice, or treatment. All predictions should be verified manually by a qualified cardiologist.*
