import cv2
import os
import uuid
import numpy as np
from ultralytics import YOLO
import torch
from ultralytics.nn.tasks import DetectionModel
from torch.nn.modules.container import Sequential
from ultralytics.nn.modules import Conv

# Update the VIDEO_MODEL_PATH to use a relative path for cross-platform compatibility
VIDEO_MODEL_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'model', 'best.pt')

try:
    # Check if the model file exists
    if not os.path.exists(VIDEO_MODEL_PATH):
        raise FileNotFoundError(f"Model file not found at {VIDEO_MODEL_PATH}")

    # PyTorch 2.6+ changed the default of weights_only from False → True, which
    # breaks loading YOLO models that contain custom Ultralytics classes.
    # We monkey-patch torch.load to force weights_only=False only during model
    # loading at startup (the model file is our own trusted checkpoint).
    _original_torch_load = torch.load

    def _patched_torch_load(*args, **kwargs):
        kwargs.setdefault('weights_only', False)
        return _original_torch_load(*args, **kwargs)

    torch.load = _patched_torch_load
    try:
        video_model = YOLO(VIDEO_MODEL_PATH)
        print("Video model loaded successfully.")
    finally:
        # Always restore the original torch.load regardless of success/failure
        torch.load = _original_torch_load

except Exception as e:
    print(f"Error loading video model: {e}")
    video_model = None

def process_video(video_path):
    """
    Process the uploaded video using your trained YOLOv8 model
    """
    try:
        if video_model is None:
            raise Exception("Video model not loaded properly")

        # Generate a unique filename for the processed video
        processed_filename = f"processed_{uuid.uuid4().hex}.mp4"
        processed_path = os.path.join('static', 'uploads', processed_filename)
        
        # Open the video file
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise Exception("Could not open video file")

        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        # Define the codec and create VideoWriter object
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(processed_path, fourcc, fps, (frame_width, frame_height))
        
        if not out.isOpened():
            raise Exception("Could not create output video file")

        results = []
        frame_count = 0
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
                
            # Perform detection every nth frame to save processing time
            if frame_count % 5 == 0:
                # Run YOLOv8 inference
                yolo_results = video_model(frame)
                
                # Process results
                for result in yolo_results:
                    boxes = result.boxes.xyxy.cpu().numpy()
                    confidences = result.boxes.conf.cpu().numpy()
                    class_ids = result.boxes.cls.cpu().numpy().astype(int)
                    
                    # Get class names from your model
                    class_names = video_model.names
                    
                    # Draw bounding boxes and labels
                    for box, conf, cls_id in zip(boxes, confidences, class_ids):
                        x1, y1, x2, y2 = map(int, box)
                        label = f"{class_names[cls_id]} {conf:.2f}"
                        
                        # Draw rectangle and label
                        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                        cv2.putText(frame, label, (x1, y1 - 10), 
                                   cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
                        
                        # Store detection results
                        results.append({
                            'timestamp': frame_count / fps,
                            'disease': class_names[cls_id],
                            'confidence': float(conf),
                            'bbox': [x1, y1, x2, y2]
                        })
            
            # Write the frame to the output video
            out.write(frame)
            frame_count += 1
        
        # Release everything
        cap.release()
        out.release()
        
        # Generate summary statistics
        if results:
            diseases = [r['disease'] for r in results]
            most_common = max(set(diseases), key=diseases.count)
            total_detections = len(results)
        else:
            most_common = "No diseases detected"
            total_detections = 0
        
        return {
            'status': 'success',
            'original_video': video_path,
            'processed_video': f'/static/uploads/{processed_filename}',
            'detections': results,
            'summary': {
                'total_detections': total_detections,
                'most_common_disease': most_common,
                'duration': frame_count / fps
            }
        }
        
    except Exception as e:
        import traceback
        print(f"Error processing video: {str(e)}")
        print(traceback.format_exc())
        return {
            'status': 'error',
            'message': str(e)
        }