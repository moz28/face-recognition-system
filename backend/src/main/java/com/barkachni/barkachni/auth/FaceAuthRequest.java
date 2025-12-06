package com.barkachni.barkachni.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class FaceAuthRequest {
    private String email;
    private String faceImage; // Base64 encoded image
} 