// Task Management Application
class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentEditId = null;
        this.taskToDelete = null;
        this.draggedTask = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.renderTasks();
        this.updateStats();
    }

    // Event Binding
    bindEvents() {
        // Modal controls
        document.getElementById('addTaskBtn').addEventListener('click', () => this.openModal());
        document.querySelector('.close').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        
        // Form submission
        document.getElementById('taskForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        // Search and filter
        document.getElementById('searchInput').addEventListener('input', () => this.filterTasks());
        document.getElementById('filterPriority').addEventListener('change', () => this.filterTasks());
        document.getElementById('filterStatus').addEventListener('change', () => this.filterTasks());
        
        // Confirmation modal
        document.getElementById('confirmCancel').addEventListener('click', () => this.closeConfirmModal());
        document.getElementById('confirmDelete').addEventListener('click', () => this.confirmDelete());
        
        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('taskModal');
            const confirmModal = document.getElementById('confirmModal');
            if (e.target === modal) this.closeModal();
            if (e.target === confirmModal) this.closeConfirmModal();
        });

        // Initialize drag and drop
        this.initDragAndDrop();
    }

    // Task CRUD Operations
    addTask(taskData) {
        const task = {
            id: Date.now(),
            title: taskData.title,
            description: taskData.description,
            dueDate: taskData.dueDate,
            priority: taskData.priority,
            status: 'todo',
            createdAt: new Date().toISOString()
        };
        
        this.tasks.push(task);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.showNotification('Task added successfully!', 'success');
    }

    editTask(id, taskData) {
        const taskIndex = this.tasks.findIndex(task => task.id === id);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = {
                ...this.tasks[taskIndex],
                ...taskData
            };
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
            this.showNotification('Task updated successfully!', 'success');
        }
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(task => task.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        this.showNotification('Task deleted successfully!', 'success');
    }

    updateTaskStatus(taskId, newStatus) {
        console.log(`Updating task ${taskId} to status: ${newStatus}`);
        const taskIndex = this.tasks.findIndex(task => task.id === taskId);
        if (taskIndex !== -1) {
            const oldStatus = this.tasks[taskIndex].status;
            if (oldStatus !== newStatus) {
                this.tasks[taskIndex].status = newStatus;
                this.saveTasks();
                this.renderTasks();
                this.updateStats();
                this.showNotification(`Task moved to ${this.getStatusText(newStatus)}`, 'success');
            }
        }
    }

    // Modal Management
    openModal(task = null) {
        const modal = document.getElementById('taskModal');
        const modalTitle = document.getElementById('modalTitle');
        const form = document.getElementById('taskForm');
        
        if (task) {
            // Edit mode
            modalTitle.textContent = 'Edit Task';
            this.populateForm(task);
            this.currentEditId = task.id;
        } else {
            // Add mode
            modalTitle.textContent = 'Add New Task';
            form.reset();
            this.currentEditId = null;
        }
        
        modal.style.display = 'block';
        document.getElementById('taskTitle').focus();
    }

    closeModal() {
        document.getElementById('taskModal').style.display = 'none';
        document.getElementById('taskForm').reset();
        this.currentEditId = null;
    }

    populateForm(task) {
        document.getElementById('taskId').value = task.id;
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskDueDate').value = task.dueDate || '';
        document.getElementById('taskPriority').value = task.priority;
    }

    // Form Handling
    handleFormSubmit(e) {
        e.preventDefault();
        
        const formData = {
            title: document.getElementById('taskTitle').value.trim(),
            description: document.getElementById('taskDescription').value.trim(),
            dueDate: document.getElementById('taskDueDate').value,
            priority: document.getElementById('taskPriority').value
        };

        // Validation
        if (!formData.title) {
            this.showNotification('Task title is required!', 'error');
            return;
        }

        if (this.currentEditId) {
            this.editTask(this.currentEditId, formData);
        } else {
            this.addTask(formData);
        }

        this.closeModal();
    }

    // Task Rendering - FIXED VERSION
    renderTasks() {
        const filteredTasks = this.getFilteredTasks();
        
        console.log('Rendering tasks:', filteredTasks);
        
        // Clear all columns
        document.getElementById('todoTasks').innerHTML = '';
        document.getElementById('inprogressTasks').innerHTML = '';
        document.getElementById('doneTasks').innerHTML = '';

        // Render tasks to their respective columns
        filteredTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            const containerId = `${task.status}Tasks`;
            const container = document.getElementById(containerId);
            
            console.log(`Task ${task.id} (${task.title}) -> Container: ${containerId}`, container);
            
            if (container) {
                container.appendChild(taskElement);
            } else {
                console.error(`Container not found: ${containerId}`);
            }
        });

        // Update empty states
        this.updateEmptyStates();
    }

    createTaskElement(task) {
        const taskDiv = document.createElement('div');
        taskDiv.className = `task-card ${task.priority}-priority`;
        taskDiv.setAttribute('draggable', 'true');
        taskDiv.setAttribute('data-task-id', task.id);

        const dueDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date';
        const statusText = this.getStatusText(task.status);
        
        taskDiv.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                <div class="task-actions">
                    <button class="task-action-btn status-btn" title="Change status">🔄</button>
                    <button class="task-action-btn edit-btn" title="Edit task">✏️</button>
                    <button class="task-action-btn delete-btn" title="Delete task">🗑️</button>
                </div>
            </div>
            ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="task-due-date">${dueDate}</span>
                <span class="task-status">${statusText}</span>
                <span class="priority-badge priority-${task.priority}">${task.priority}</span>
            </div>
            <div class="status-options" style="display: none; margin-top: 10px; text-align: center;">
                <button class="btn btn-small status-option" data-status="todo">To Do</button>
                <button class="btn btn-small status-option" data-status="inprogress">In Progress</button>
                <button class="btn btn-small status-option" data-status="done">Done</button>
            </div>
        `;

        // Add event listeners
        taskDiv.querySelector('.edit-btn').addEventListener('click', () => this.openModal(task));
        taskDiv.querySelector('.delete-btn').addEventListener('click', () => this.openDeleteConfirm(task.id));
        
        // Status change button
        const statusBtn = taskDiv.querySelector('.status-btn');
        const statusOptions = taskDiv.querySelector('.status-options');
        
        statusBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            statusOptions.style.display = statusOptions.style.display === 'none' ? 'block' : 'none';
        });

        // Status option buttons
        taskDiv.querySelectorAll('.status-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const newStatus = btn.dataset.status;
                this.updateTaskStatus(task.id, newStatus);
                statusOptions.style.display = 'none';
            });
        });

        // Add drag events
        this.addDragEvents(taskDiv);

        return taskDiv;
    }

    getStatusText(status) {
        const statusMap = {
            'todo': 'To Do',
            'inprogress': 'In Progress',
            'done': 'Done'
        };
        return statusMap[status] || status;
    }

    // Drag and Drop Implementation
    initDragAndDrop() {
        const columns = document.querySelectorAll('.column');
        
        columns.forEach(column => {
            // Allow drop
            column.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                column.classList.add('drop-zone');
            });

            column.addEventListener('dragenter', (e) => {
                e.preventDefault();
                column.classList.add('drop-zone');
            });

            column.addEventListener('dragleave', (e) => {
                if (!column.contains(e.relatedTarget)) {
                    column.classList.remove('drop-zone');
                }
            });

            column.addEventListener('drop', (e) => {
                e.preventDefault();
                column.classList.remove('drop-zone');
                
                const taskId = parseInt(e.dataTransfer.getData('text/plain'));
                const newStatus = column.dataset.status;
                
                console.log(`Dropped task ${taskId} into ${newStatus} column`);
                
                if (taskId && newStatus) {
                    this.updateTaskStatus(taskId, newStatus);
                }
            });
        });
    }

    addDragEvents(taskElement) {
        const taskId = parseInt(taskElement.dataset.taskId);

        taskElement.addEventListener('dragstart', (e) => {
            this.draggedTask = this.tasks.find(t => t.id === taskId);
            taskElement.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', taskId.toString());
        });

        taskElement.addEventListener('dragend', () => {
            taskElement.classList.remove('dragging');
            document.querySelectorAll('.column').forEach(col => col.classList.remove('drop-zone'));
            this.draggedTask = null;
        });
    }

    // Search and Filter
    filterTasks() {
        this.renderTasks();
    }

    getFilteredTasks() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const priorityFilter = document.getElementById('filterPriority').value;
        const statusFilter = document.getElementById('filterStatus').value;

        return this.tasks.filter(task => {
            const matchesSearch = task.title.toLowerCase().includes(searchTerm) || 
                                (task.description && task.description.toLowerCase().includes(searchTerm));
            const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
            const matchesStatus = statusFilter === 'all' || task.status === statusFilter;

            return matchesSearch && matchesPriority && matchesStatus;
        });
    }

    // Stats and Analytics
    updateStats() {
        const totalTasks = this.tasks.length;
        const todoCount = this.tasks.filter(task => task.status === 'todo').length;
        const inProgressCount = this.tasks.filter(task => task.status === 'inprogress').length;
        const doneCount = this.tasks.filter(task => task.status === 'done').length;

        console.log('Stats:', { totalTasks, todoCount, inProgressCount, doneCount });

        // Update the DOM elements
        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('todoCount').textContent = todoCount;
        document.getElementById('inProgressCount').textContent = inProgressCount;
        document.getElementById('doneCount').textContent = doneCount;
    }

    updateEmptyStates() {
        const columns = [
            { id: 'todoTasks', status: 'todo' },
            { id: 'inprogressTasks', status: 'inprogress' },
            { id: 'doneTasks', status: 'done' }
        ];
        
        columns.forEach(({ id, status }) => {
            const container = document.getElementById(id);
            if (!container) {
                console.error(`Container not found: ${id}`);
                return;
            }
            
            const hasTasks = container.querySelector('.task-card') !== null;
            
            // Remove existing empty state
            const existingEmptyState = container.querySelector('.empty-state');
            if (existingEmptyState) {
                existingEmptyState.remove();
            }
            
            // Add empty state if no tasks
            if (!hasTasks) {
                const emptyMessage = document.createElement('div');
                emptyMessage.className = 'empty-state';
                emptyMessage.innerHTML = `
                    <p style="text-align: center; color: var(--light-text); padding: 2rem; font-style: italic;">
                        No ${this.getStatusText(status).toLowerCase()} tasks
                    </p>
                `;
                container.appendChild(emptyMessage);
            }
        });
    }

    // Delete Confirmation
    openDeleteConfirm(taskId) {
        this.taskToDelete = taskId;
        document.getElementById('confirmModal').style.display = 'block';
    }

    closeConfirmModal() {
        document.getElementById('confirmModal').style.display = 'none';
        this.taskToDelete = null;
    }

    confirmDelete() {
        if (this.taskToDelete) {
            this.deleteTask(this.taskToDelete);
            this.closeConfirmModal();
        }
    }

    // Utility Methods
    loadTasks() {
        try {
            const stored = localStorage.getItem('taskManagerTasks');
            const tasks = stored ? JSON.parse(stored) : [];
            console.log('Loaded tasks:', tasks);
            return tasks;
        } catch (error) {
            console.error('Error loading tasks from localStorage:', error);
            return [];
        }
    }

    saveTasks() {
        try {
            localStorage.setItem('taskManagerTasks', JSON.stringify(this.tasks));
            console.log('Saved tasks:', this.tasks);
        } catch (error) {
            console.error('Error saving tasks to localStorage:', error);
            this.showNotification('Error saving tasks!', 'error');
        }
    }

    escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add styles
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem 1.5rem',
            borderRadius: 'var(--border-radius)',
            color: 'white',
            fontWeight: '500',
            zIndex: '1001',
            animation: 'slideIn 0.3s ease, slideOut 0.3s ease 2.7s',
            maxWidth: '300px'
        });

        // Set background color based on type
        const bgColors = {
            success: '#28a745',
            error: '#dc3545',
            info: '#17a2b8'
        };
        notification.style.backgroundColor = bgColors[type] || bgColors.info;

        document.body.appendChild(notification);

        // Remove notification after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
}

// Add additional CSS styles
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    @keyframes slideOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100%);
        }
    }
    
    .empty-state {
        transition: all 0.3s ease;
    }
    
    .task-status {
        font-size: 0.8rem;
        color: var(--light-text);
        background: var(--light-bg);
        padding: 0.2rem 0.5rem;
        border-radius: 12px;
        margin-right: 0.5rem;
    }
    
    .btn-small {
        padding: 0.3rem 0.8rem;
        font-size: 0.8rem;
        margin: 0 0.2rem;
    }
    
    .status-options {
        border-top: 1px solid var(--border-color);
        padding-top: 0.5rem;
    }
    
    .status-option {
        transition: all 0.2s ease;
    }
    
    .status-option:hover {
        transform: scale(1.05);
    }
    
    /* Improved drag and drop visual feedback */
    .drop-zone {
        background-color: rgba(67, 97, 238, 0.1) !important;
        border: 2px dashed var(--primary-color) !important;
        transition: all 0.3s ease;
    }
    
    .task-card.dragging {
        opacity: 0.5;
        transform: rotate(5deg);
        box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
    }
`;
document.head.appendChild(additionalStyles);

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const taskManager = new TaskManager();
    
    // Add some sample tasks for demonstration if no tasks exist
    if (taskManager.tasks.length === 0) {
        console.log('Adding sample tasks...');
        
        taskManager.addTask({
            title: 'Welcome to TaskFlow!',
            description: 'This is your first task. You can edit, delete, or move it between columns.',
            dueDate: new Date().toISOString().split('T')[0],
            priority: 'medium'
        });
        
        taskManager.addTask({
            title: 'Try drag and drop',
            description: 'Drag this task to different columns to change its status.',
            dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            priority: 'high'
        });
        
        taskManager.addTask({
            title: 'Completed task example',
            description: 'This task is already marked as done.',
            dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            priority: 'low'
        });
        
        // Move tasks to different statuses to demonstrate all columns
        setTimeout(() => {
            const tasks = taskManager.tasks;
            if (tasks.length >= 3) {
                // Move second task to "In Progress"
                taskManager.updateTaskStatus(tasks[1].id, 'inprogress');
                // Move third task to "Done" 
                taskManager.updateTaskStatus(tasks[2].id, 'done');
            }
        }, 500);
    }
});