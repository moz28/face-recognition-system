import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { FaceRecognitionService } from '../../services/face-recognition/face-recognition.service';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-face-auth',
  templateUrl: './face-auth.component.html',
  styleUrls: ['./face-auth.component.css']
})
export class FaceAuthComponent implements OnInit {
  @ViewChild('video') videoElement!: ElementRef;
  @ViewChild('canvas') canvasElement!: ElementRef;
  
  email: string = '';
  loading: boolean = false;
  error: string = '';
  capturedImage: string | null = null;
  stream: MediaStream | null = null;

  constructor(
    private faceService: FaceRecognitionService,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
  }

  startCamera(): void {
    this.loading = true;
    this.error = '';
    
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        this.stream = stream;
        this.videoElement.nativeElement.srcObject = stream;
        this.videoElement.nativeElement.play();
        this.loading = false;
      })
      .catch(err => {
        this.error = `Error accessing webcam: ${err.message}`;
        this.loading = false;
      });
  }

  captureImage(): void {
    const video = this.videoElement.nativeElement;
    const canvas = this.canvasElement.nativeElement;
    const context = canvas.getContext('2d');
    
    if (video.videoWidth && video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      this.capturedImage = canvas.toDataURL('image/jpeg');
    } else {
      this.error = 'Cannot capture image before video is initialized';
    }
  }

  retake(): void {
    this.capturedImage = null;
  }

  authenticate(): void {
    if (!this.email || !this.capturedImage) {
      this.error = 'Email and face image are required';
      return;
    }

    this.loading = true;
    this.error = '';

    this.authService.loginWithFace({
      email: this.email,
      faceImage: this.capturedImage
    }).subscribe({
      next: () => {
        this.stopCamera();
        this.loading = false;
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.error = error || 'Authentication failed';
        this.loading = false;
      }
    });
  }

  stopCamera(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }
} 