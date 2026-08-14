from pathlib import Path
import wfdb

# Project paths
PROJECT_DIR = Path(__file__).resolve().parent
DATA_DIR = PROJECT_DIR / "dataset"

# Load ECG record
record = wfdb.rdrecord(str(DATA_DIR / "100"))

# Load annotations
annotation = wfdb.rdann(str(DATA_DIR / "100"), "atr")

print("=" * 50)
print("ECG Record Loaded Successfully")
print("=" * 50)

print("Record Name:", record.record_name)
print("Sampling Frequency:", record.fs)
print("Signal Length:", record.sig_len)
print("Number of Channels:", record.n_sig)
print("Signal Names:", record.sig_name)

print("\nTotal Annotations:", len(annotation.sample))


import matplotlib.pyplot as plt

signal = record.p_signal[:, 0]

plt.figure(figsize=(15,4))
plt.plot(signal[:3000])
plt.title("Raw ECG Signal (Record 100)")
plt.xlabel("Samples")
plt.ylabel("Amplitude")
plt.grid(True)

plt.show()


import numpy as np

print("\nSignal Information")
print("-" * 30)

print("Shape:", signal.shape)
print("Maximum:", np.max(signal))
print("Minimum:", np.min(signal))
print("Mean:", np.mean(signal))
print("Standard Deviation:", np.std(signal))
print("Missing Values:", np.isnan(signal).sum())

print("\nFirst 20 Annotation Symbols")
print(annotation.symbol[:20])

print("\nFirst 20 Sample Positions")
print(annotation.sample[:20])


VALID_LABELS = {'N', 'L', 'R', 'A', 'V', 'F'}

filtered_samples = []
filtered_labels = []

for sample, label in zip(annotation.sample, annotation.symbol):
    if label in VALID_LABELS:
        filtered_samples.append(sample)
        filtered_labels.append(label)

print("\nValid Heartbeats:", len(filtered_labels))
print("Unique Labels:", sorted(set(filtered_labels)))

from scipy.signal import butter, filtfilt

def highpass_filter(signal, cutoff=0.5, fs=360, order=2):
    b, a = butter(order, cutoff/(fs/2), btype="high")
    return filtfilt(b, a, signal)

def lowpass_filter(signal, cutoff=40, fs=360, order=2):
    b, a = butter(order, cutoff/(fs/2), btype="low")
    return filtfilt(b, a, signal)

filtered_signal = highpass_filter(signal)
filtered_signal = lowpass_filter(filtered_signal)


plt.figure(figsize=(15,4))
plt.plot(signal[:3000], label="Raw")
plt.plot(filtered_signal[:3000], label="Filtered")
plt.legend()
plt.show()

from sklearn.preprocessing import StandardScaler

scaler = StandardScaler()

normalized_signal = scaler.fit_transform(
    filtered_signal.reshape(-1,1)
).flatten()

print("Mean:", normalized_signal.mean())
print("Std:", normalized_signal.std())

WINDOW_BEFORE = 90
WINDOW_AFTER = 144

beats = []
labels = []

for sample, label in zip(filtered_samples, filtered_labels):

    start = sample - WINDOW_BEFORE
    end = sample + WINDOW_AFTER

    if start >= 0 and end < len(normalized_signal):

        beat = normalized_signal[start:end]

        if len(beat) == WINDOW_BEFORE + WINDOW_AFTER:
            beats.append(beat)
            labels.append(label)

beats = np.array(beats)

print("\nNumber of Beats:", len(beats))
print("Each Beat Shape:", beats.shape)

label_map = {
    'N':0,
    'L':1,
    'R':2,
    'A':3,
    'V':4,
    'F':5
}

numeric_labels = np.array([label_map[label] for label in labels])

print(numeric_labels[:20])

import os

os.makedirs("processed_data", exist_ok=True)

np.save("processed_data/X.npy", beats)
np.save("processed_data/y.npy", numeric_labels)

print("Dataset saved successfully.")