from flask import Flask, request, jsonify
import numpy as np
import io
from PIL import Image
import base64
import torch
from facenet_pytorch import MTCNN, InceptionResnetV1
import os
import pickle
import json

app = Flask(__name__)

# Add CORS headers to all responses
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS, PUT, DELETE'
    response.headers['Access-Control-Allow-Headers'] = 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization'
    return response

@app.route('/options', methods=['OPTIONS'])
def options():
    return '', 204

# Initialize models
device = 'cpu'  # Force CPU to avoid CUDA issues
mtcnn = MTCNN(keep_all=True, device=device)
facenet_model = InceptionResnetV1(pretrained='vggface2').eval().to(device)

# Database to store face embeddings
face_db = {}
DB_PATH = 'face_embeddings.pkl'

# Load existing face embeddings if available
def load_embeddings():
    global face_db
    if os.path.exists(DB_PATH):
        try:
            with open(DB_PATH, 'rb') as f:
                face_db = pickle.load(f)
            print(f'Loaded {len(face_db)} face embeddings from disk')
        except Exception as e:
            print(f'Error loading embeddings: {e}')
            face_db = {}

# Save face embeddings to disk
def save_embeddings():
    try:
        with open(DB_PATH, 'wb') as f:
            pickle.dump(face_db, f)
        print(f'Saved {len(face_db)} face embeddings to disk')
    except Exception as e:
        print(f'Error saving embeddings: {e}')

# Load embeddings at startup
load_embeddings()

@app.route('/register', methods=['POST'])
def register_face():
    data = request.json
    user_id = data.get('userId')
    image_b64 = data.get('image')
    
    if not user_id or not image_b64:
        return jsonify({'error': 'Missing user ID or image'}), 400
    
    try:
        # Decode base64 image
        image_data = base64.b64decode(image_b64.split(',')[1] if ',' in image_b64 else image_b64)
        image = Image.open(io.BytesIO(image_data)).convert('RGB')
        
        # Detect faces
        boxes, _ = mtcnn.detect(image)
        if boxes is None or len(boxes) == 0:
            return jsonify({'error': 'No face detected in the image'}), 400
        if len(boxes) > 1:
            return jsonify({'error': 'Multiple faces detected, please use an image with only one face'}), 400
        
        # Extract face
        box = boxes[0]
        # Ensure box coordinates are integers
        box = [int(coord) for coord in box]
        x1, y1, x2, y2 = box
        # Add some margin
        margin = 20
        x1 = max(0, x1 - margin)
        y1 = max(0, y1 - margin)
        x2 = min(image.width, x2 + margin)
        y2 = min(image.height, y2 + margin)
        face_img = image.crop((x1, y1, x2, y2))
        
        # Resize to the size the model expects
        face_img = face_img.resize((160, 160))
        # Convert to tensor
        face_tensor = torch.tensor(np.array(face_img)).float()
        # Ensure correct shape: [batch_size, channels, height, width]
        face_tensor = face_tensor.permute(2, 0, 1).unsqueeze(0)
        # Normalize pixel values
        face_tensor = face_tensor / 255.0
        
        # Get face embedding
        with torch.no_grad():
            embedding = facenet_model(face_tensor).detach().cpu().numpy()[0]
        
        # Store embedding
        face_db[user_id] = embedding.tolist()  # Convert to list for JSON serialization
        save_embeddings()
        
        return jsonify({'success': True, 'message': 'Face registered successfully'})
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/verify', methods=['POST'])
def verify_face():
    data = request.json
    user_id = data.get('userId')
    image_b64 = data.get('image')
    
    if not user_id or not image_b64:
        return jsonify({'error': 'Missing user ID or image'}), 400
    
    if user_id not in face_db:
        return jsonify({'error': 'User not registered'}), 404
    
    try:
        # Decode base64 image
        image_data = base64.b64decode(image_b64.split(',')[1] if ',' in image_b64 else image_b64)
        image = Image.open(io.BytesIO(image_data)).convert('RGB')
        
        # Detect faces
        boxes, _ = mtcnn.detect(image)
        if boxes is None or len(boxes) == 0:
            return jsonify({'error': 'No face detected in the image'}), 400
        
        # Extract face
        box = boxes[0]
        # Ensure box coordinates are integers
        box = [int(coord) for coord in box]
        x1, y1, x2, y2 = box
        # Add some margin
        margin = 20
        x1 = max(0, x1 - margin)
        y1 = max(0, y1 - margin)
        x2 = min(image.width, x2 + margin)
        y2 = min(image.height, y2 + margin)
        face_img = image.crop((x1, y1, x2, y2))
        
        # Resize to the size the model expects
        face_img = face_img.resize((160, 160))
        # Convert to tensor
        face_tensor = torch.tensor(np.array(face_img)).float()
        # Ensure correct shape: [batch_size, channels, height, width]
        face_tensor = face_tensor.permute(2, 0, 1).unsqueeze(0)
        # Normalize pixel values
        face_tensor = face_tensor / 255.0
        
        # Get face embedding
        with torch.no_grad():
            embedding = facenet_model(face_tensor).detach().cpu().numpy()[0]
        
        # Compare embeddings using cosine similarity
        stored_embedding = np.array(face_db[user_id])  # Convert back to numpy array
        similarity = np.dot(embedding, stored_embedding) / (np.linalg.norm(embedding) * np.linalg.norm(stored_embedding))
        
        # Check if similarity exceeds threshold
        threshold = 0.85  # Increased threshold for better accuracy
        is_match = similarity > threshold
        
        return jsonify({
            'success': True,
            'isMatch': bool(is_match),
            'similarity': float(similarity),
            'threshold': threshold
        })
    
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/users', methods=['GET'])
def list_users():
    return jsonify({
        'success': True,
        'users': list(face_db.keys())
    })

@app.route('/user/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    if user_id in face_db:
        del face_db[user_id]
        save_embeddings()
        return jsonify({'success': True, 'message': f'User {user_id} deleted'})
    return jsonify({'error': 'User not found'}), 404

@app.route('/', methods=['GET'])
def home():
    return jsonify({'status': 'Face Recognition Service is running'})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000) 