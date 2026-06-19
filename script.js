const STORAGE_KEY = 'student-management-system';

const form = document.getElementById('studentForm');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const errorMessage = document.getElementById('errorMessage');
const searchInput = document.getElementById('searchInput');
const tableBody = document.getElementById('studentTableBody');
const exportBtn = document.getElementById('exportBtn');

const studentIdInput = document.getElementById('studentId');
const studentNameInput = document.getElementById('studentName');
const departmentInput = document.getElementById('department');
const yearInput = document.getElementById('year');
const emailInput = document.getElementById('email');
const photoInput = document.getElementById('photo');

const totalStudentsEl = document.getElementById('totalStudents');
const cseCountEl = document.getElementById('cseCount');
const eceCountEl = document.getElementById('eceCount');
const aimlCountEl = document.getElementById('aimlCount');

let students = [];
let editStudentId = null;
let selectedPhoto = '';

function loadStudents() {
  const savedStudents = localStorage.getItem(STORAGE_KEY);
  if (savedStudents) {
    try {
      students = JSON.parse(savedStudents);
    } catch (error) {
      students = [];
    }
  }
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function showError(message) {
  errorMessage.textContent = message;
}

function clearError() {
  errorMessage.textContent = '';
}

function resetForm() {
  form.reset();
  editStudentId = null;
  selectedPhoto = '';
  formTitle.textContent = 'Add Student';
  submitBtn.textContent = 'Add Student';
  cancelEditBtn.classList.add('hidden');
  clearError();
}

function validateStudent(student) {
  const trimmedStudentId = student.studentId.trim();
  const trimmedName = student.studentName.trim();
  const trimmedDepartment = student.department.trim();
  const trimmedYear = student.year.trim();
  const trimmedEmail = student.email.trim();

  if (!trimmedStudentId || !trimmedName || !trimmedDepartment || !trimmedYear || !trimmedEmail) {
    return 'All fields are required.';
  }

  if (!/^[A-Za-z0-9-]+$/.test(trimmedStudentId)) {
    return 'Student ID can contain letters, numbers, and hyphens only.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return 'Please enter a valid email address.';
  }

  if (Number(trimmedYear) < 1 || Number(trimmedYear) > 6) {
    return 'Year must be between 1 and 6.';
  }

  const duplicate = students.some(
    (std) => std.studentId.toLowerCase() === trimmedStudentId.toLowerCase() && std.id !== editStudentId
  );

  if (duplicate) {
    return 'This Student ID already exists.';
  }

  return '';
}

function updateDashboard() {
  const total = students.length;
  const cse = students.filter((student) => student.department === 'CSE').length;
  const ece = students.filter((student) => student.department === 'ECE').length;
  const aiml = students.filter((student) => student.department === 'AIML').length;

  totalStudentsEl.textContent = total;
  cseCountEl.textContent = cse;
  eceCountEl.textContent = ece;
  aimlCountEl.textContent = aiml;
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}

function renderStudents(filteredStudents = students) {
  if (!filteredStudents.length) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="empty-state">No students found.</td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = '';

  filteredStudents.forEach((student) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>
        <img class="student-photo" src="${student.photo || 'https://via.placeholder.com/48'}" alt="${student.studentName}" />
      </td>
      <td>${student.studentId}</td>
      <td>${student.studentName}</td>
      <td>${student.department}</td>
      <td>${student.year}</td>
      <td>${student.email}</td>
      <td>
        <div class="actions">
          <button class="btn btn-secondary edit-btn" data-id="${student.id}">Edit</button>
          <button class="btn btn-danger delete-btn" data-id="${student.id}">Delete</button>
        </div>
      </td>
    `;
    tableBody.appendChild(row);
  });
}

function addStudent(studentData) {
  if (!studentData.id) {
    studentData.id = Date.now().toString();
  }
  students.push(studentData);
  saveStudents();
  updateDashboard();
  renderStudents();
}

function updateStudent(studentId, updatedData) {
  students = students.map((student) =>
    student.id === studentId ? { ...student, ...updatedData } : student
  );
  saveStudents();
  updateDashboard();
  renderStudents();
}

function deleteStudent(studentId) {
  students = students.filter((student) => student.id !== studentId);
  saveStudents();
  updateDashboard();
  renderStudents();
}

function exportToCSV() {
  const rows = [
    ['Student ID', 'Student Name', 'Department', 'Year', 'Email']
  ];

  students.forEach((student) => {
    rows.push([
      student.studentId,
      student.studentName,
      student.department,
      student.year,
      student.email
    ]);
  });

  const csvContent = rows
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'students.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  let photoValue = selectedPhoto;

  if (photoInput.files && photoInput.files[0]) {
    try {
      photoValue = await readFileAsDataURL(photoInput.files[0]);
    } catch (error) {
      showError('Could not read the selected image.');
      return;
    }
  }

  const studentData = {
    id: editStudentId || Date.now().toString(),
    studentId: studentIdInput.value,
    studentName: studentNameInput.value,
    department: departmentInput.value,
    year: yearInput.value,
    email: emailInput.value,
    photo: photoValue || ''
  };

  const validationError = validateStudent(studentData);
  if (validationError) {
    showError(validationError);
    return;
  }

  if (editStudentId) {
    updateStudent(editStudentId, studentData);
    resetForm();
  } else {
    addStudent(studentData);
    resetForm();
  }
});

photoInput.addEventListener('change', (event) => {
  const file = event.target.files && event.target.files[0];
  if (file) {
    selectedPhoto = file.name;
  }
});

cancelEditBtn.addEventListener('click', () => {
  resetForm();
});

searchInput.addEventListener('input', (event) => {
  const query = event.target.value.trim().toLowerCase();
  const filtered = students.filter((student) =>
    student.studentName.toLowerCase().includes(query) ||
    student.studentId.toLowerCase().includes(query)
  );
  renderStudents(filtered);
});

exportBtn.addEventListener('click', exportToCSV);

tableBody.addEventListener('click', (event) => {
  const target = event.target;

  if (target.classList.contains('edit-btn')) {
    const studentId = target.dataset.id;
    const student = students.find((item) => item.id === studentId);

    if (!student) return;

    editStudentId = student.id;
    studentIdInput.value = student.studentId;
    studentNameInput.value = student.studentName;
    departmentInput.value = student.department;
    yearInput.value = student.year;
    emailInput.value = student.email;
    selectedPhoto = student.photo || '';
    formTitle.textContent = 'Edit Student';
    submitBtn.textContent = 'Update Student';
    cancelEditBtn.classList.remove('hidden');
    clearError();
    studentIdInput.focus();
    return;
  }

  if (target.classList.contains('delete-btn')) {
    const studentId = target.dataset.id;
    deleteStudent(studentId);
  }
});

loadStudents();
updateDashboard();
renderStudents();
