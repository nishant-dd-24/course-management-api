-- V2: indexes on foreign-key columns used as query filters.
-- PostgreSQL does not index foreign-key columns automatically.
--   courses.instructor_id  -> CourseRepository.findCourses (instructorId filter), GET /courses/my
--   enrollments.course_id  -> EnrollmentRepository.findEnrollments (courseId filter), GET /enrollments/{courseId}
-- enrollments.student_id needs no extra index: it is the leading column of
-- enrollments_student_id_course_id_key.
-- IF NOT EXISTS keeps this safe on databases baselined from an earlier ddl-auto=update schema.

CREATE INDEX IF NOT EXISTS idx_courses_instructor_id ON courses (instructor_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments (course_id);
