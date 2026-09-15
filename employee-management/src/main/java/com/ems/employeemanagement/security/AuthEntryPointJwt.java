package com.ems.employeemanagement.security;

import com.ems.employeemanagement.exception.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;

@Component
public class AuthEntryPointJwt implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    public AuthEntryPointJwt() {
        this.objectMapper = new ObjectMapper();
        this.objectMapper.registerModule(new JavaTimeModule());
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException authException) throws IOException {

        String path = request.getRequestURI();
        String accept = request.getHeader("Accept");

        // If it's an API call (path starts with /api paths or client explicitly wants JSON)
        boolean isApiRequest = path.startsWith("/auth/") || path.startsWith("/employees")
                || path.startsWith("/departments") || path.startsWith("/roles")
                || path.startsWith("/attendance") || path.startsWith("/leave")
                || path.startsWith("/dashboard")
                || (accept != null && accept.contains(MediaType.APPLICATION_JSON_VALUE));

        if (isApiRequest) {
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            ErrorResponse errorResponse = new ErrorResponse(
                    Instant.now(),
                    HttpStatus.UNAUTHORIZED.value(),
                    HttpStatus.UNAUTHORIZED.getReasonPhrase(),
                    "Unauthorized: Full authentication is required to access this resource",
                    path,
                    null
            );
            objectMapper.writeValue(response.getOutputStream(), errorResponse);
        } else {
            // Browser page navigation - redirect to SPA
            response.sendRedirect("/");
        }
    }
}

