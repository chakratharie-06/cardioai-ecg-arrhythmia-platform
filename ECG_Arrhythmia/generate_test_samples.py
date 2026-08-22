import os
import pandas as pd

raw_dir = r"c:\Users\chakr\OneDrive\Desktop\ecg\ECG_Arrhythmia\ECG-Arrythmia-Detection\data\raw"
out_dir = r"c:\Users\chakr\OneDrive\Desktop\ecg\test_samples"
os.makedirs(out_dir, exist_ok=True)

files_to_sample = {
    "100_ekg.csv": "100_sample_normal.csv",
    "109_ekg.csv": "109_sample_lbbb.csv",
    "119_ekg.csv": "119_sample_apc.csv",
    "200_ekg.csv": "200_sample_pvc.csv",
    "213_ekg.csv": "213_sample_fusion.csv"
}

print("Generating sliced test samples...")
for src_name, dest_name in files_to_sample.items():
    src_path = os.path.join(raw_dir, src_name)
    dest_path = os.path.join(out_dir, dest_name)
    
    if os.path.exists(src_path):
        print(f"Slicing {src_name} -> {dest_name}...")
        df = pd.read_csv(src_path, nrows=5000)
        df.to_csv(dest_path, index=False)
        print(f"Saved: {dest_path} ({os.path.getsize(dest_path)/1024:.1f} KB)")
    else:
        print(f"Warning: Source file {src_path} not found.")

print("Done! Sliced test samples are ready in:", out_dir)
