package com.nishant.coursemanagement.dto.course;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Builder;

@Builder
@Schema(description = "Course full-update request payload")
public record CourseUpdateRequest(
        @Schema(description = "Updated course title", example = "Java Backend Mastery")
        @NotBlank(message = "Title is required")
        @Size(max = 100, message = "Title must be at most 100 characters")
        String title,

        @Schema(description = "Updated course description", example = "Build production-grade APIs with Spring Boot")
        @NotBlank(message = "Description is required")
        @Size(max = 2000, message = "Description must be at most 2000 characters")
        String description,

        @Schema(description = "Updated maximum seats", example = "30")
        @Min(value = 1, message = "Max seats must be at least 1, or you can leave it null for keeping max seats unchanged")
        Long maxSeats
) {
}
