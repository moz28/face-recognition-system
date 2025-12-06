import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { FaceRecognitionService } from '../../services/face-recognition/face-recognition.service';
import { AuthService } from '../../services/auth/auth.service';

@Component({
  selector: 'app-face-register',
  templateUrl: './face-register.component.html',
  styleUrls: ['./face-register.component.css']
})
export class FaceRegisterComponent implements OnInit {
  @ViewChild('video') videoElement!: ElementRef;
  @ViewChild('canvas') canvasElement!: ElementRef;
  
  loading: boolean = false;
  error: string = '';
  success: string = '';
  capturedImage: string | null = null;
  stream: MediaStream | null = null;

  constructor(
    private faceService: FaceRecognitionService,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // Check if user is authenticated
    this.authService.isAuthenticated$.subscribe(isAuthenticated => {
      if (!isAuthenticated) {
        this.router.navigate(['/login']);
      }
    });
  }

  startCamera(): void {
    this.loading = true;
    this.error = '';
    this.success = '';
    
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

  registerFace(): void {
    if (!this.capturedImage) {
      this.error = 'Face image is required';
      return;
    }

    this.loading = true;
    this.error = '';
    this.success = '';

    this.authService.registerFace(this.capturedImage).subscribe({
      next: (response) => {
        this.stopCamera();
        this.loading = false;
        this.success = 'Face registered successfully. You can now use face authentication.';
      },
      error: (error) => {
        this.error = error || 'Face registration failed';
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