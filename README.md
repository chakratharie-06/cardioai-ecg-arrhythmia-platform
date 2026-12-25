# 🫀 CardioAI — AI-Powered ECG Intelligence & Arrhythmia Detection

\<p align="center">   \*\*An intelligent ECG analysis platform powered by Deep Learning and Biomedical Signal Processing.\*\* \</p>

\<p align="center">   \<img src="docs/images/dashboard.png" alt="CardioAI Dashboard" width="100%"> \</p>

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/Python-FastAPI-blue?logo=fastapi](https://img.shields.io/badge/Python-FastAPI-blue?logo=fastapi)">
&#x20; \<img src="[https://img.shields.io/badge/React-TypeScript-blue?logo=react](https://img.shields.io/badge/React-TypeScript-blue?logo=react)">
&#x20; \<img src="[https://img.shields.io/badge/Deep%20Learning-CNN--LSTM-purple](https://img.shields.io/badge/Deep%20Learning-CNN--LSTM-purple)">
&#x20; \<img src="[https://img.shields.io/badge/Database-SQLite-lightgrey?logo=sqlite](https://img.shields.io/badge/Database-SQLite-lightgrey?logo=sqlite)">
&#x20; \<img src="[https://img.shields.io/badge/Container-Docker-blue?logo=docker](https://img.shields.io/badge/Container-Docker-blue?logo=docker)">
\</p>

## 📌 Overview

CardioAI is an AI-powered ECG Intelligence platform designed to analyze electrocardiogram (ECG) signals and identify abnormal cardiac rhythm patterns using deep learning.

The platform combines biomedical signal processing with a CNN–LSTM hybrid architecture to classify ECG heartbeat patterns into six rhythm categories.

It provides an interactive dashboard for ECG waveform visualization, automated arrhythmia classification, manual waveform measurements, patient record management, and PDF report generation.

The primary objective is to make ECG signal analysis more accessible, interactive, and understandable through Artificial Intelligence.

## ✨ Key Features

### 1. AI-Powered Arrhythmia Detection

- Deep learning-based ECG classification.
- CNN–LSTM hybrid architecture.
- Trained using the MIT-BIH Arrhythmia Database.
- Classification across six ECG rhythm categories.

### 2. Interactive ECG Visualization

- Lead II ECG waveform visualization.
- High-frequency waveform rendering.
- Interactive signal exploration.
- ECG signal analysis interface.

### 3. Digital Caliper Measurement

- Interactive click-and-drag measurement tool.
- Horizontal interval measurement (milliseconds).
- Vertical voltage measurement (mV).
- Beat-to-beat heart rate calculation (BPM).

### 4. Patient Records Management

- Patient demographic information.
- ECG analysis records.
- Organized analysis history.

### 5. Automated PDF Reporting

- Generate professional ECG analysis reports.
- Report generation using ReportLab.
- Downloadable clinical-style documentation.

### 6. Modern Dashboard

- Dark-themed interface.
- Animated ECG visualization.
- Responsive React-based UI.
- Organized analysis and navigation experience.

## 🖥️ Application Screenshots

### Dashboard
![CardioAI Dashboard](docs/images/dashboard.png)

### ECG Signal Analysis
![ECG Analysis](docs/images/ecg-analysis.png)

### AI Prediction Results
![Prediction Results](docs/images/prediction-results.png)

### Digital Caliper
![Digital Caliper](docs/images/digital-caliper.png)

### Patient Records
![Patient Records](docs/images/ecg-records.png)

### PDF Report
![PDF Report](docs/images/pdf-report.png)


## 🧠 Deep Learning Architecture

CardioAI uses a hybrid CNN–LSTM architecture for ECG heartbeat classification.

**Convolutional Neural Network (CNN)**

- Extracts important morphological features from ECG signals.
- Identifies patterns in waveform shapes.
- Learns relevant features from heartbeat segments.

**Long Short-Term Memory (LSTM)**

- Learns sequential dependencies in ECG data.
- Captures temporal relationships between signal features.
- Helps identify rhythm patterns across heartbeat sequences.

The combination of CNN and LSTM enables the model to learn both spatial waveform characteristics and temporal dependencies.

## ⚙️ ECG Analysis Workflow

```mermaid
flowchart TD
    A[ECG Signal Input] --> B[Signal Validation]
    B --> C[Signal Preprocessing]
    C --> D[Filtering and Segmentation]
    D --> E[CNN Feature Extraction]
    E --> F[LSTM Sequence Learning]
    F --> G[Arrhythmia Classification]
    G --> H[Analysis Results]
    H --> I[Visualization and PDF Report]
```

## ❤️ Supported ECG Rhythm Categories

| Label | Rhythm Category                    |
| ----- | ---------------------------------- |
| N     | Normal Sinus Rhythm                |
| LBBB  | Left Bundle Branch Block           |
| RBBB  | Right Bundle Branch Block          |
| APC   | Atrial Premature Contractions      |
| PVC   | Premature Ventricular Contractions |
| F     | Fusion Beats                       |

## 🛠️ Technology Stack

| Component         | Technologies            |
| ----------------- | ----------------------- |
| Frontend          | React, TypeScript, Vite |
| Styling           | Tailwind CSS            |
| Backend           | Python, FastAPI         |
| Database          | SQLite                  |
| ORM               | SQLAlchemy              |
| Deep Learning     | TensorFlow, Keras       |
| Signal Processing | SciPy                   |
| Visualization     | Recharts                |
| PDF Generation    | ReportLab               |
| Server            | Uvicorn                 |
| Containerization  | Docker, Docker Compose  |

## 📊 Dataset

**MIT-BIH Arrhythmia Database**

CardioAI uses the MIT-BIH Arrhythmia Database for ECG heartbeat classification.

Dataset source: [PhysioNet – MIT-BIH Arrhythmia Database](https://physionet.org/content/mitdb/1.0.0/)

The dataset contains annotated ECG recordings used widely in cardiac signal-processing and arrhythmia research.

## 🏗️ Project Architecture

```text
CardioAI/
│
├── ECG_Arrhythmia/
│   └── ECG classification and model-related components
│
├── cardioai/
│   └── Application components
│
├── test_samples/
│   └── ECG testing samples
│
├── docs/
│   └── images/
│       └── Application screenshots
│
├── .github/
│   └── workflows/
│
├── .gitignore
├── start_prototype.bat
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Python
- Node.js and npm
- Docker Desktop (for Docker-based execution)
- Git

### Clone the Repository

```bash
git clone https://github.com/chakratharie-06/cardioai-ecg-arrhythmia-platform.git

cd cardioai-ecg-arrhythmia-platform
```

### Run Using Docker

If the Docker Compose configuration is present in the repository root:

```bash
docker compose up --build -d
```

Access the application:

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:8000](http://localhost:8000)
- API Documentation: [http://localhost:8000/docs](http://localhost:8000/docs)

## 🔮 Future Enhancements

- Expand ECG classification to additional arrhythmia categories.
- Improve model evaluation and performance benchmarking.
- Integrate advanced explainable AI techniques.
- Support additional ECG leads and recording formats.
- Explore real-time ECG monitoring capabilities.
- Improve visualization and analysis capabilities.

## ⚕️ Medical Disclaimer

CardioAI is an AI-assisted research and educational prototype. It is not a certified medical device and must not be used as a substitute for professional medical diagnosis, advice, or treatment.

All AI-generated predictions and measurements should be independently verified by qualified healthcare professionals.

## 👨‍💻 Author

**Chakratharie V.**

AI & Machine Learning Engineering Student

- GitHub: [https://github.com/chakratharie-06](https://github.com/chakratharie-06)

---

\<p align="center">
&#x20; \*\*CardioAI — Bringing Artificial Intelligence to ECG Intelligence.\*\*
\</p>
