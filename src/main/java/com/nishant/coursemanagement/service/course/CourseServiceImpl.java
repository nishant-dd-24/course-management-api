package com.nishant.coursemanagement.service.course;

import com.nishant.coursemanagement.dto.common.PageResponse;
import com.nishant.coursemanagement.dto.course.*;
import com.nishant.coursemanagement.entity.Course;
import com.nishant.coursemanagement.entity.User;
import com.nishant.coursemanagement.event.events.course.CourseUpdatedEvent;
import com.nishant.coursemanagement.exception.ExceptionUtil;
import com.nishant.coursemanagement.mapper.CourseMapper;
import com.nishant.coursemanagement.mapper.PageableMapper;
import com.nishant.coursemanagement.repository.course.CourseRepository;
import com.nishant.coursemanagement.security.AuthUtil;
import com.nishant.coursemanagement.log.annotation.Loggable;
import com.nishant.coursemanagement.util.Sanitizer;
import com.nishant.coursemanagement.util.StringUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static com.nishant.coursemanagement.log.annotation.LogLevel.DEBUG;
import static com.nishant.coursemanagement.log.annotation.LogLevel.WARN;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final AuthUtil authUtil;
    private final ExceptionUtil exceptionUtil;
    private final CourseQueryService courseQueryService;
    private final ApplicationEventPublisher eventPublisher;

    private void validateCourseOwnership(Course course, User currentUser) {
        if (!course.getInstructor().getId().equals(currentUser.getId())) {
            throw exceptionUtil.notFound("Course not found");
        }
    }

    private void validateMaxSeats(Course course, Long newMaxSeats) {
        if (newMaxSeats != null && newMaxSeats < course.getEnrolledStudents()) {
            throw exceptionUtil.badRequest(
                    "Max seats cannot be lower than the number of enrolled students (" + course.getEnrolledStudents() + ")");
        }
    }

    @Override
    @Loggable(
            action = "CREATE_COURSE",
            includeCurrentUser = true
    )
    public CourseResponse createCourse(CourseRequest request) {
        User currentUser = authUtil.getCurrentUser();
        request = Sanitizer.sanitizeCourseRequest(request);
        Course course = CourseMapper.toEntity(request, currentUser);
        Course saved = courseRepository.save(course);
        eventPublisher.publishEvent(new CourseUpdatedEvent(saved.getId()));
        return CourseMapper.toResponse(saved);
    }

    @Override
    @Loggable(
            action = "GET_COURSE",
            extras = {"#id"},
            extraKeys = {"courseId"},
            level = DEBUG
    )
    public CourseResponse getCourseById(Long id) {
        return courseQueryService.getCourseResponseById(id);
    }

    @Override
    @Loggable(
            action = "GET_ACTIVE_COURSE",
            extras = {"#id"},
            extraKeys = {"courseId"},
            level = DEBUG
    )
    public CourseResponse getActiveCourse(Long id) {
        return courseQueryService.getActiveCourseResponse(id);
    }

    @Override
    @Loggable(
            action = "GET_ALL_COURSES",
            extras = {"#request.title()", "#request.isActive()", "#request.instructorId()", "#request.page()", "#request.size()"},
            extraKeys = {"title", "isActive", "instructorId", "pageNumber", "pageSize"},
            level = DEBUG
    )
    public PageResponse<CourseResponse> getAllCourses(CourseSearchRequest request) {
        String title = StringUtil.makeQueryLike(request.title());
        Pageable pageable = PageableMapper.toPageable(request);
        return courseQueryService.getAllCourses(title, request.isActive(), request.instructorId(), pageable);
    }

    @Override
    @Loggable(
            action = "GET_ALL_ACTIVE_COURSES",
            extras = {"#request.title()", "#request.instructorId()", "#request.page()", "#request.size()"},
            extraKeys = {"title", "instructorId", "pageNumber", "pageSize"},
            level = DEBUG
    )
    public PageResponse<CourseResponse> getAllActiveCourses(CourseSearchRequest request) {
        String title = StringUtil.makeQueryLike(request.title());
        Pageable pageable = PageableMapper.toPageable(request);
        return courseQueryService.getAllCourses(title, true, request.instructorId(), pageable);
    }

    @Override
    @Loggable(
            action = "GET_MY_COURSES",
            extras = {"#request.title()", "#request.isActive()", "#request.page()", "#request.size()"},
            extraKeys = {"title", "isActive", "pageNumber", "pageSize"},
            includeCurrentUser = true,
            level = DEBUG
    )
    public PageResponse<CourseResponse> getMyCourses(CourseSearchRequest request) {
        String title = StringUtil.makeQueryLike(request.title());
        Long instructorId = authUtil.getCurrentUser().getId();
        Pageable pageable = PageableMapper.toPageable(request);
        return courseQueryService.getAllCourses(title, request.isActive(), instructorId, pageable);
    }

    @Override
    @Loggable(
            action = "UPDATE_COURSE",
            extras = {"#id"},
            extraKeys = {"courseId"},
            includeCurrentUser = true
    )
    public CourseResponse updateCourse(Long id, CourseUpdateRequest request) {
        User currentUser = authUtil.getCurrentUser();
        Course course = courseQueryService.getCourseById(id);
        validateCourseOwnership(course, currentUser);
        validateMaxSeats(course, request.maxSeats());
        request = Sanitizer.sanitizeCourseUpdateRequest(request);
        course.setTitle(request.title());
        course.setDescription(request.description());
        if(request.maxSeats()!=null)course.setMaxSeats(request.maxSeats());
        Course saved = courseRepository.save(course);
        eventPublisher.publishEvent(new CourseUpdatedEvent(saved.getId()));
        return CourseMapper.toResponse(saved);
    }

    @Loggable(
            action = "PATCH_COURSE_PAYLOAD",
            level = DEBUG,
            message = "Applying patch to course",
            extras = {"#course.getId()", "#request.title()", "#request.description()", "#request.maxSeats()"},
            extraKeys = {"courseId", "title", "description", "maxSeats"}
    )
    private void applyPatch(Course course, CoursePatchRequest request) {
        Optional.ofNullable(request.title())
                .map(StringUtil::normalize)
                .ifPresent(course::setTitle);
        Optional.ofNullable(request.description())
                .map(StringUtil::normalize)
                .ifPresent(course::setDescription);
        Optional.ofNullable(request.maxSeats())
                .ifPresent(course::setMaxSeats);
    }

    private void validatePatchRequest(CoursePatchRequest request) {
        if (request.title() == null && request.description() == null && request.maxSeats() == null) {
            throw exceptionUtil.badRequest("At least one field must be provided for patching");
        }
        if (StringUtil.isBlankButNotNull(request.title())) {
            throw exceptionUtil.badRequest("Title cannot be blank");
        }
        if (StringUtil.isBlankButNotNull(request.description())) {
            throw exceptionUtil.badRequest("Description cannot be blank");
        }
    }

    @Override
    @Loggable(
            action = "PATCH_COURSE",
            extras = {"#id"},
            extraKeys = {"courseId"},
            includeCurrentUser = true
    )
    public CourseResponse patchCourse(Long id, CoursePatchRequest request) {
        validatePatchRequest(request);
        User currentUser = authUtil.getCurrentUser();
        Course course = courseQueryService.getCourseById(id);
        validateCourseOwnership(course, currentUser);
        validateMaxSeats(course, request.maxSeats());
        applyPatch(course, request);
        Course saved = courseRepository.save(course);
        eventPublisher.publishEvent(new CourseUpdatedEvent(saved.getId()));
        return CourseMapper.toResponse(saved);
    }

    private void updateCourseStatus(Course course, boolean isActive) {
        course.setIsActive(isActive);
        Course saved = courseRepository.save(course);
        eventPublisher.publishEvent(new CourseUpdatedEvent(saved.getId()));
    }

    @Override
    @Loggable(
            action = "DEACTIVATE_COURSE",
            extras = {"#id"},
            extraKeys = {"courseId"},
            includeCurrentUser = true,
            level = WARN
    )
    public void deactivateCourse(Long id) {
        User currentUser = authUtil.getCurrentUser();
        Course course = courseQueryService.getCourseById(id);
        validateCourseOwnership(course, currentUser);
        updateCourseStatus(course, false);
    }

    @Override
    @Loggable(
            action = "ACTIVATE_COURSE",
            extras = {"#id"},
            extraKeys = {"courseId"},
            includeCurrentUser = true,
            level = WARN
    )
    public void activateCourse(Long id) {
        User currentUser = authUtil.getCurrentUser();
        Course course = courseQueryService.getCourseById(id);
        validateCourseOwnership(course, currentUser);
        updateCourseStatus(course, true);
    }
}
