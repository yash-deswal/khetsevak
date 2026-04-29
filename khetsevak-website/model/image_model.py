import cv2
import numpy as np
from tensorflow.keras.models import load_model
from PIL import Image
import os
import uuid
from ultralytics import YOLO

# Load your image classification model
IMAGE_MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'model', 'plant_disease_prediction_model.h5')
image_model = load_model(IMAGE_MODEL_PATH)

# Class names for your image model (update with your actual classes)
IMAGE_CLASS_NAMES = ['Bacterial-Leaf-Blight', 'Bacterial-Leaf-Streak', 'Bacterial-Panicle-Blight', 'Blast', 'Brown-Spot', 'Dead-Heart', 'Downy-Mildew', 'Hispa', 'Normal', 'Tungro']

def preprocess_image(image_path, target_size=(224, 224)):
    """Preprocess image for your CNN model"""
    img = Image.open(image_path)
    img = img.resize(target_size)
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)  # Add batch dimension
    return img_array

def process_image(image_path):
    """
    Process the uploaded image using your trained CNN model
    """
    try:
        # Preprocess the image
        processed_img = preprocess_image(image_path)
        
        # Make prediction
        predictions = image_model.predict(processed_img)
        predicted_class = np.argmax(predictions[0])
        confidence = np.max(predictions[0])
        disease = IMAGE_CLASS_NAMES[predicted_class]
        
        # Generate a unique filename for the processed image
        processed_filename = f"processed_{uuid.uuid4().hex}.jpg"
        processed_path = os.path.join('static', 'uploads', processed_filename)
        
        # Save the original image as processed for now
        # (You might want to overlay predictions on the image)
        img = Image.open(image_path)
        img.save(processed_path)
        
        # Treatment suggestions based on disease
        treatments = {
            'Blast': 'Apply fungicides like tricyclazole or azoxystrobin and use resistant varieties.',
            'Bacterial-Leaf-Blight': 'Use copper-based bactericides and practice field sanitation by removing infected debris.',
            'Brown-Spot': 'Apply manganese sulfate foliar spray and improve soil nutrition with balanced fertilization.',
            'Dead-Heart': 'Remove and destroy affected plants, use neem-based insecticides for stem borer control.',
            'Downy-Mildew': 'Spray metalaxyl or mancozeb fungicides and ensure proper field drainage.',
            'Bacterial-Panicle-Blight': 'Apply streptomycin sulfate during flowering and avoid excessive nitrogen fertilization.',
            'Normal': 'Maintain good agricultural practices including balanced fertilization and proper water management.',
            'Hispa': 'Spray carbaryl or imidacloprid and manually remove leaf-mining larvae.',
            'Bacterial-Leaf-Streak': 'Use copper hydroxide sprays and avoid overhead irrigation to reduce spread.',
            'Tungro': 'Control green leafhopper vectors with insecticides and plant resistant varieties like IR36.'
        }
        
        return {
            'status': 'success',
            'original_image': image_path,
            'processed_image': f'/static/uploads/{processed_filename}',
            'disease': disease,
            'confidence': float(confidence),
            'treatment': treatments.get(disease, 'Consult agricultural expert.')
        }
        
    except Exception as e:
        return {
            'status': 'error',
            'message': str(e)
        }