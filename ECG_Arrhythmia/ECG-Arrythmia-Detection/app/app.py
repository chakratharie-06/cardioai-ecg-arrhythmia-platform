import streamlit as st
import numpy as np
import pandas as pd
import os

try:
    from tensorflow.keras.models import load_model
except Exception:
    load_model = None


# -----------------------------
# Load Model
# -----------------------------

model_path = os.path.join(
    os.path.dirname(__file__),
    "..",
    "models",
    "ecg_cnn_model.keras"
)

model_error = None

if load_model is None:
    model = None
    model_error = "TensorFlow is not installed in this environment."
else:
    try:
        model = load_model(model_path)
    except Exception as exc:
        model = None
        model_error = f"Could not load model: {exc}"


# Classes
classes = ["F", "N", "S", "V"]


# -----------------------------
# App UI
# -----------------------------

st.title("ECG Arrhythmia Detection using AI")

st.write(
    "Upload ECG data to detect heartbeat abnormalities."
)

if model_error:
    st.warning(model_error)


uploaded_file = st.file_uploader(
    "Upload ECG CSV file",
    type=["csv"]
)


if uploaded_file is not None:

    st.success("File uploaded successfully!")

    # Read file
    data = pd.read_csv(uploaded_file)


    # Preview
    st.subheader("ECG Data Preview")
    st.write(data.head())


    if "MLII" in data.columns:

        # ECG Graph
        st.subheader("ECG Waveform")

        ecg_signal = data["MLII"].dropna()

        # Plot only first 500 samples
        st.line_chart(
            ecg_signal[:500]
        )


        # Prediction
        signal = ecg_signal.values


        if len(signal) >= 360:

            sample = signal[:360]

            sample = sample.reshape(
                1,
                360,
                1
            )


            if model is None:
                st.error(
                    "Prediction is unavailable because the model could not be loaded."
                )
                st.stop()

            prediction = model.predict(sample)


            predicted_index = np.argmax(
                prediction
            )

            predicted_class = classes[predicted_index]

            confidence = (
                np.max(prediction) * 100
            )


            st.subheader("Prediction Result")


            if predicted_class == "N":
                st.success(
                    "Heartbeat: Normal"
                )

            elif predicted_class == "V":
                st.error(
                    "Heartbeat: Ventricular Arrhythmia"
                )

            elif predicted_class == "S":
                st.warning(
                    "Heartbeat: Supraventricular Arrhythmia"
                )

            else:
                st.warning(
                    "Heartbeat: Fusion Beat"
                )


            st.write(
                f"Confidence: {confidence:.2f}%"
            )


            # Probability chart
            st.subheader("Prediction Probabilities")

            probability_df = pd.DataFrame(
                {
                    "Class": classes,
                    "Probability (%)": prediction[0] * 100
                }
            )

            st.bar_chart(
                probability_df.set_index("Class")
            )


        else:
            st.error(
                "Not enough ECG samples."
            )


    else:
        st.error(
            "MLII column not found."
        )