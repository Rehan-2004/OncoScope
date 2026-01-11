import tensorflow as tf
import numpy as np
from PIL import Image
from tensorflow.keras.preprocessing import image
from tensorflow.keras.applications.densenet import preprocess_input
import io

class BrainTumorDetector:
    def __init__(self, model_path='brain_tumor_densenet121 (1).h5'):
        """Initialize the model"""
        self.model = tf.keras.models.load_model(model_path)
        # Class order must match training data
        self.class_names = ['glioma', 'meningioma', 'no_tumor', 'pituitary']
        
    def preprocess_image(self, image_bytes):
        """Preprocess the image for model input using DenseNet preprocessing"""
        # Open image from bytes
        img = Image.open(io.BytesIO(image_bytes))
        
        # Convert to RGB if needed
        if img.mode != 'RGB':
            img = img.convert('RGB')
        
        # Resize to model input size (224x224 for DenseNet121)
        img = img.resize((224, 224))
        
        # Convert to array
        img_array = image.img_to_array(img)
        
        # Add batch dimension
        img_array = np.expand_dims(img_array, axis=0)
        
        # Apply DenseNet preprocessing (IMPORTANT!)
        # This handles proper normalization for DenseNet121
        img_array = preprocess_input(img_array)
        
        return img_array
    
    def predict(self, image_bytes):
        """Make prediction on image"""
        # Preprocess image
        processed_image = self.preprocess_image(image_bytes)
        
        # Make prediction
        predictions = self.model.predict(processed_image)
        
        # Get predicted class and confidence
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx])
        predicted_class = self.class_names[predicted_class_idx]
        
        # Get all class probabilities
        class_probabilities = {
            self.class_names[i]: float(predictions[0][i]) 
            for i in range(len(self.class_names))
        }
        
        return {
            'predicted_class': predicted_class,
            'confidence': confidence,
            'probabilities': class_probabilities
        }