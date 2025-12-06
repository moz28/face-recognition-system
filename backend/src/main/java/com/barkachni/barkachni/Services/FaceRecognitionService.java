package com.barkachni.barkachni.Services;

import com.barkachni.barkachni.entities.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class FaceRecognitionService {

    private final RestTemplate restTemplate;

    @Value("${face.recognition.api.url:http://localhost:5000}")
    private String faceApiUrl;

    /**
     * Register a user's face in the face recognition system
     * 
     * @param userId The user ID for identification
     * @param base64Image Base64 encoded image of the user's face
     * @return true if registration was successful, false otherwise
     */
    public boolean registerFace(String userId, String base64Image) {
        try {
            Map<String, String> requestBody = new HashMap<>();
            requestBody.put("userId", userId);
            requestBody.put("image", base64Image);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> request = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                faceApiUrl + "/register", 
                request, 
                Map.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return (boolean) response.getBody().getOrDefault("success", false);
            }
            return false;
        } catch (Exception e) {
            // Log error
            return false;
        }
    }

    /**
     * Verify a user's face against their stored face data
     * 
     * @param userId The user ID for identification
     * @param base64Image Base64 encoded image of the user's face to verify
     * @return true if face matches, false otherwise
     */
    public boolean verifyFace(String userId, String base64Image) {
        try {
            Map<String, String> requestBody = new HashMap<>();
            requestBody.put("userId", userId);
            requestBody.put("image", base64Image);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, String>> request = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                faceApiUrl + "/verify", 
                request, 
                Map.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return (boolean) response.getBody().getOrDefault("isMatch", false);
            }
            return false;
        } catch (Exception e) {
            // Log error
            return false;
        }
    }

    /**
     * Delete a user's face data from the face recognition system
     * 
     * @param userId The user ID to delete
     * @return true if deletion was successful, false otherwise
     */
    /*public boolean deleteFaceData(String userId) {
        try {
            ResponseEntity<Map> response = restTemplate.delete(
                faceApiUrl + "/user/" + userId, 
                Map.class
            );
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return (boolean) response.getBody().getOrDefault("success", false);
            }
            return false;
        } catch (Exception e) {
            // Log error
            return false;
        }
    }*/
} 