import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FaceRecognitionService {
  private apiUrl = `${environment.apiUrl}`;

  constructor(private http: HttpClient) { }

  /**
   * Register a user's face for authentication
   * @param faceImage Base64 encoded image of the user's face
   * @returns Observable with the registration result
   */
  registerFace(faceImage: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/register/face`, {
      faceImage: faceImage
    });
  }

  /**
   * Authenticate using face recognition
   * @param email User's email
   * @param faceImage Base64 encoded image of the user's face
   * @returns Observable with the authentication response
   */
  authenticateWithFace(email: string, faceImage: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/authenticate/face`, {
      email: email,
      faceImage: faceImage
    });
  }

  /**
   * Capture an image from the webcam
   * @returns Promise with the base64 encoded image
   */
  captureImage(): Promise<string> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) {
        reject('Could not get canvas context');
        return;
      }

      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          video.srcObject = stream;
          video.play();

          video.onloadedmetadata = () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            // Delay to ensure video is playing
            setTimeout(() => {
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              
              // Stop all video tracks
              (video.srcObject as MediaStream).getTracks().forEach(track => track.stop());
              
              // Get base64 image
              const imageData = canvas.toDataURL('image/jpeg');
              resolve(imageData);
            }, 300);
          };
        })
        .catch(error => {
          reject('Error accessing webcam: ' + error);
        });
    });
  }
} 