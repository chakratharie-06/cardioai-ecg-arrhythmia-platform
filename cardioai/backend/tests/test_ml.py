"""
CardioAI ML Inference & Signal Preprocessing Tests
"""

import numpy as np
import pytest
from app.ml.inference import (
    _bandpass_filter,
    _zscore_normalise,
    _detect_r_peaks,
    _estimate_heart_rate,
    model_manager,
)


def test_bandpass_filter():
    # Synthetic sine wave + noise
    fs = 360
    t = np.linspace(0, 5, fs * 5)
    clean_signal = np.sin(2 * np.pi * 1.5 * t)
    noisy_signal = clean_signal + 0.5 * np.sin(2 * np.pi * 50 * t)  # 50Hz noise

    filtered = _bandpass_filter(noisy_signal, fs=fs)
    assert filtered.shape == noisy_signal.shape
    assert np.all(np.isfinite(filtered))


def test_zscore_normalise():
    signal = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    norm = _zscore_normalise(signal)
    assert np.isclose(norm.mean(), 0.0, atol=1e-5)
    assert np.isclose(norm.std(), 1.0, atol=1e-5)


def test_r_peak_detection():
    # Create synthetic periodic spikes mimicking R-peaks at 1 sec intervals (fs=360)
    fs = 360
    signal = np.zeros(fs * 4)
    expected_peaks = [360, 720, 1080]
    for p in expected_peaks:
        signal[p] = 3.5  # prominent peak

    detected = _detect_r_peaks(signal, fs=fs)
    assert len(detected) == len(expected_peaks)
    assert _estimate_heart_rate(detected, fs=fs) == 60


def test_model_manager_status():
    model_manager.load_model()
    # Ensure manager loaded without crashing
    assert model_manager.model is not None or model_manager._model_loaded is False
