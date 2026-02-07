from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from ai_model_service import BrainTumorDetector
import os
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize the model globally
detector = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event handler for startup and shutdown"""
    global detector
    # Startup
    try:
        # The model file should be in the parent directory of server
        model_path = os.path.join(os.path.dirname(__file__), '..', 'brain_tumor_densenet121 (1).h5')
        logger.info(f"Loading model from: {model_path}")
        detector = BrainTumorDetector(model_path)
        logger.info("Model loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load model: {str(e)}")
        raise
    
    yield
    
    # Shutdown
    logger.info("Shutting down...")

app = FastAPI(title="Brain Tumor Detection API", lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": detector is not None
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Make a tumor prediction on an uploaded MRI image
    
    Returns:
        - tumorType: The predicted tumor type (glioma, meningioma, notumor, pituitary)
        - confidence: Confidence score (0-1)
        - allProbabilities: Probabilities for all tumor types
    """
    if detector is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    try:
        # Read the uploaded file
        contents = await file.read()
        
        # Make prediction
        result = detector.predict(contents)
        
        logger.info(f"Prediction made: {result['predicted_class']} with confidence {result['confidence']:.2f}")
        
        return {
            "tumorType": result['predicted_class'],
            "confidence": result['confidence'],
            "allProbabilities": result['probabilities']
        }
    except Exception as e:
        logger.error(f"Error during prediction: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Error processing image: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
