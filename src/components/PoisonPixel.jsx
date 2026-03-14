
import React, { useState, useRef, useCallback } from "react";

function applyAdversarialNoise(imageData, epsilon = 18) {
  const data = new Uint8ClampedArray(imageData.data);
  const w = imageData.width;
  const h = imageData.height;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;

      for (let c = 0; c < 3; c++) {
        const gx =
          -data[((y - 1) * w + (x - 1)) * 4 + c] +
          data[((y - 1) * w + (x + 1)) * 4 + c] +
          -2 * data[(y * w + (x - 1)) * 4 + c] +
          2 * data[(y * w + (x + 1)) * 4 + c] +
          -data[((y + 1) * w + (x - 1)) * 4 + c] +
          data[((y + 1) * w + (x + 1)) * 4 + c];

        const gy =
          -data[((y - 1) * w + (x - 1)) * 4 + c] +
          -2 * data[((y - 1) * w + x) * 4 + c] +
          -data[((y - 1) * w + (x + 1)) * 4 + c] +
          data[((y + 1) * w + (x - 1)) * 4 + c] +
          2 * data[((y + 1) * w + x) * 4 + c] +
          data[((y + 1) * w + (x + 1)) * 4 + c];

        const grad = gx + gy;
        const sign = grad >= 0 ? 1 : -1;
        const checker = (x + y) % 2 === 0 ? 1 : -1;
        const noise = sign * checker * epsilon;

        data[idx + c] = Math.min(255, Math.max(0, data[idx + c] + noise));
      }
    }
  }

  return new ImageData(data, w, h);
}

export default function PoisonPixel() {
  const [original, setOriginal] = useState(null);
  const [protectedImg, setProtected] = useState(null);
  const [step, setStep] = useState("upload");
  const [noiseLevel, setNoiseLevel] = useState(18);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const processImage = useCallback((file) => {
    if (!file || !file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const originalUrl = e.target.result;
      setOriginal(originalUrl);
      setStep("processing");

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        setTimeout(() => {
          const poisoned = applyAdversarialNoise(imageData, noiseLevel);
          ctx.putImageData(poisoned, 0, 0);
          const protectedUrl = canvas.toDataURL("image/png");
          setProtected(protectedUrl);
          setStep("done");
        }, 1000);
      };
      img.src = originalUrl;
    };
    reader.readAsDataURL(file);
  }, [noiseLevel]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file.name);
      processImage(file);
    }
  };

  const downloadProtected = () => {
    const a = document.createElement("a");
    a.href = protectedImg;
    a.download = "protected_image.png";
    a.click();
  };

  const reset = () => {
    setOriginal(null);
    setProtected(null);
    setStep("upload");
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="app-container">
      <div className="header">
        <h1>PoisonPixel</h1>
        <p>Protect your images from AI analysis with adversarial noise</p>
      </div>

      {step === "upload" && (
        <div className="upload-section">
          <div className="file-input-wrapper">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="file-input"
              id="file-input"
            />
            <label htmlFor="file-input" className="file-input-label">
              {selectedFile ? `Selected: ${selectedFile}` : "Choose Image to Protect"}
            </label>
          </div>

          {selectedFile && (
            <div style={{ marginBottom: '2rem', color: '#666', fontSize: '1rem' }}>
              ✓ {selectedFile} selected
            </div>
          )}

          <div className="slider-container">
            <label className="slider-label">
              Protection Strength: <span className="slider-value">{noiseLevel}</span>
            </label>
            <input
              type="range"
              min="8"
              max="32"
              value={noiseLevel}
              onChange={(e) => setNoiseLevel(Number(e.target.value))}
              className="slider"
            />
            <div style={{ textAlign: 'center', marginTop: '0.5rem', color: '#666', fontSize: '0.9rem' }}>
              Lower = Subtle protection, Higher = Strong protection
            </div>
          </div>
        </div>
      )}

      {step === "processing" && (
        <div className="processing">
          <div className="spinner"></div>
          <h2>Processing Image...</h2>
          <p>Applying adversarial noise with strength {noiseLevel} to protect your image from AI analysis</p>
          <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
            This may take a few seconds depending on image size
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="result-section">
          <div className="image-comparison">
            <div className="image-container">
              <h3>Original Image</h3>
              <img src={original} alt="Original" />
            </div>
            <div className="image-container">
              <h3>Protected Image</h3>
              <img src={protectedImg} alt="Protected" />
            </div>
          </div>

          <div className="button-group">
            <button onClick={downloadProtected} className="btn">
              Download Protected Image
            </button>
            <button onClick={reset} className="btn btn-secondary">
              Protect Another Image
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
