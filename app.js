const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();

// Application configuration
const PORT = 5000;
const DATA_FILE = path.join(__dirname, 'courses.json');

const VALID_STATUSES = [
    'Not Started',
    'In Progress',
    'Completed'
];

// Middleware to parse incoming JSON requests
app.use(express.json());

// Show a small API index when someone opens the server's root URL.
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to the CodeCraftHub API',
        endpoints: {
            courses: '/api/courses',
            courseById: '/api/courses/:id'
        }
    });
});

// Initialize courses.json automatically
function initializeDataFile() {
    // Create the data folder too, in case the project is moved without it.
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });

    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
    }
}

// Read courses from the JSON file
function loadCourses() {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    const courses = JSON.parse(data);

    if (!Array.isArray(courses)) {
        throw new Error('Invalid courses.json format');
    }

    return courses;
}

// Save courses to the JSON file
function saveCourses(courses) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(courses, null, 2));
}

// Generate the next available course ID
function getNextId(courses) {
    if (courses.length === 0) {
        return 1;
    }

    return Math.max(...courses.map(course => course.id)) + 1;
}

// Validate a course date in YYYY-MM-DD format
function isValidDate(date) {
    if (typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    return !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date;
}

// Validate course input
function validateCourse(data, isUpdate = false) {
    const requiredFields = [
        'name',
        'description',
        'target_date',
        'status'
    ];

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return 'Request body must be a JSON object';
    }

    if (!isUpdate) {
        const missingFields = requiredFields.filter(
            field => data[field] === undefined ||
                data[field] === null ||
                data[field] === ''
        );

        if (missingFields.length > 0) {
            return `Missing required fields: ${missingFields.join(', ')}`;
        }
    } else if (Object.keys(data).length === 0) {
        return 'Provide at least one field to update';
    }

    if (data.name !== undefined &&
        (typeof data.name !== 'string' || !data.name.trim())) {
        return 'Course name must be a non-empty string';
    }

    if (data.description !== undefined &&
        (typeof data.description !== 'string' ||
            !data.description.trim())) {
        return 'Description must be a non-empty string';
    }

    if (data.target_date !== undefined &&
        !isValidDate(data.target_date)) {
        return 'Target date must be a valid date in YYYY-MM-DD format';
    }

    if (data.status !== undefined &&
        !VALID_STATUSES.includes(data.status)) {
        return `Invalid status. Use: ${VALID_STATUSES.join(', ')}`;
    }

    // Prevent clients from changing automatically generated fields
    if (data.id !== undefined || data.created_at !== undefined) {
        return 'ID and created_at are automatically generated';
    }

    return null;
}

// Validate course ID
function getCourseId(req, res) {
    const id = req.params.id;

    if (!/^[1-9]\d*$/.test(id)) {
        res.status(400).json({
            success: false,
            error: 'Invalid course ID'
        });

        return null;
    }

    return Number(id);
}

// GET all courses
app.get('/api/courses', (req, res) => {
    try {
        const courses = loadCourses();

        res.status(200).json({
            success: true,
            count: courses.length,
            courses
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: `Failed to retrieve courses: ${error.message}`
        });
    }
});

// GET the total number of courses and a count for each status
// Keep this route before /api/courses/:id so "stats" is not treated as an ID.
app.get('/api/courses/stats', (req, res) => {
    try {
        const courses = loadCourses();
        const coursesByStatus = Object.fromEntries(
            VALID_STATUSES.map(status => [
                status,
                courses.filter(course => course.status === status).length
            ])
        );

        res.status(200).json({
            success: true,
            total_courses: courses.length,
            courses_by_status: coursesByStatus
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: `Failed to retrieve course statistics: ${error.message}`
        });
    }
});

// GET a specific course
app.get('/api/courses/:id', (req, res) => {
    try {
        const courseId = getCourseId(req, res);

        if (courseId === null) return;

        const courses = loadCourses();
        const course = courses.find(c => c.id === courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                error: `Course with ID ${courseId} not found`
            });
        }

        res.status(200).json({
            success: true,
            course
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: `Failed to retrieve course: ${error.message}`
        });
    }
});

// POST a new course
app.post('/api/courses', (req, res) => {
    try {
        const validationError = validateCourse(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError
            });
        }

        const courses = loadCourses();

        const newCourse = {
            id: getNextId(courses),
            name: req.body.name.trim(),
            description: req.body.description.trim(),
            target_date: req.body.target_date,
            status: req.body.status,
            created_at: new Date().toISOString()
        };

        courses.push(newCourse);
        saveCourses(courses);

        res.status(201).json({
            success: true,
            message: 'Course added successfully',
            course: newCourse
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: `Failed to add course: ${error.message}`
        });
    }
});

// PUT update an existing course
app.put('/api/courses/:id', (req, res) => {
    try {
        const courseId = getCourseId(req, res);

        if (courseId === null) return;

        // This beginner-friendly PUT route updates any supplied fields.
        const validationError = validateCourse(req.body, true);

        if (validationError) {
            return res.status(400).json({
                success: false,
                error: validationError
            });
        }

        const courses = loadCourses();
        const courseIndex = courses.findIndex(
            c => c.id === courseId
        );

        if (courseIndex === -1) {
            return res.status(404).json({
                success: false,
                error: `Course with ID ${courseId} not found`
            });
        }

        const course = courses[courseIndex];

        // Update only supplied fields, leaving the other values unchanged.
        if (req.body.name !== undefined) {
            course.name = req.body.name.trim();
        }

        if (req.body.description !== undefined) {
            course.description = req.body.description.trim();
        }

        if (req.body.target_date !== undefined) {
            course.target_date = req.body.target_date;
        }

        if (req.body.status !== undefined) {
            course.status = req.body.status;
        }

        saveCourses(courses);

        res.status(200).json({
            success: true,
            message: 'Course updated successfully',
            course
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: `Failed to update course: ${error.message}`
        });
    }
});

// DELETE a course
app.delete('/api/courses/:id', (req, res) => {
    try {
        const courseId = getCourseId(req, res);

        if (courseId === null) return;

        const courses = loadCourses();
        const courseIndex = courses.findIndex(
            c => c.id === courseId
        );

        if (courseIndex === -1) {
            return res.status(404).json({
                success: false,
                error: `Course with ID ${courseId} not found`
            });
        }

        const deletedCourse = courses.splice(courseIndex, 1)[0];

        saveCourses(courses);

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully',
            deleted_course: deletedCourse
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: `Failed to delete course: ${error.message}`
        });
    }
});

// Handle malformed JSON request bodies
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            error: 'Invalid JSON request body'
        });
    }

    next(err);
});

// Initialize storage and start the server
try {
    initializeDataFile();

    app.listen(PORT, () => {
        console.log('========================================');
        console.log('CodeCraftHub API is running!');
        console.log(`Server: http://localhost:${PORT}`);
        console.log(`Data file: ${DATA_FILE}`);
        console.log('========================================');
    });
} catch (error) {
    console.error('Failed to initialize application:', error.message);
    process.exit(1);
}
