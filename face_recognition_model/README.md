# Face Recognition Service

This service provides face recognition capabilities for the BARKACHNI user management system. It uses deep learning models from the [facenet-pytorch](https://github.com/timesler/facenet-pytorch) library to extract facial features and perform face recognition.

## Features

- Face detection using MTCNN
- Face embedding extraction using FaceNet
- Face registration and verification
- Persistence of face embeddings

## Prerequisites

- Python 3.8+
- Docker (optional)

## Setup and Installation

### Using Docker (Recommended)

1. Build and start the service:

```bash
docker-compose up -d
```

2. The service will be available at `http://localhost:5000`

### Manual Installation

1. Install dependencies:

```bash
pip install -r requirements.txt
```

2. Run the service:

```bash
python app.py
```

## API Endpoints

### Register Face

```
POST /register
```

Request body:
```json
{
  "userId": "123",
  "image": "base64_encoded_image"
}
```

Response:
```json
{
  "success": true,
  "message": "Face registered successfully"
}
```

### Verify Face

```
POST /verify
```

Request body:
```json
{
  "userId": "123",
  "image": "base64_encoded_image"
}
```

Response:
```json
{
  "success": true,
  "isMatch": true,
  "similarity": 0.8562,
  "threshold": 0.7
}
```

### List Registered Users

```
GET /users
```

Response:
```json
{
  "success": true,
  "users": ["123", "456"]
}
```

### Delete User Face Data

```
DELETE /user/{userId}
```

Response:
```json
{
  "success": true,
  "message": "User 123 deleted"
}
```

## Integration with Spring Boot

The face recognition service is designed to work alongside the Spring Boot backend. The Spring Boot application communicates with this service using REST API calls.

## Performance Considerations

- The service uses in-memory storage by default with persistence to disk.
- For production use, consider implementing a database storage solution. 