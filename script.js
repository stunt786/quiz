// Quiz Admin Panel JavaScript
class QuizAdmin {
    constructor() {
        this.questions = new Map();
        this.teams = new Map();
        this.currentTeam = 1;
        this.currentQuestion = null;
        this.quizStarted = false;
        this.autoReveal = false;
        this.soundEnabled = true;
        this.askedQuestions = new Set(); // Track which questions have been asked
        this.correctlyAnsweredQuestions = new Set(); // Track which questions were answered correctly
        this.currentQuestionTriedTeams = new Set(); // Track which teams have tried current question
        this.questionStartingTeam = null; // Track which team started the current question
        this.questionPassedToAudience = false; // Track if current question has been passed to audience
        this.nextQuestionTeam = 1; // Track which team should get the next new question
        
        // Timer settings
        this.timerEnabled = false;
        this.firstTeamTimer = 30; // seconds
        this.passedTeamTimer = 20; // seconds
        this.currentTimer = null;
        this.timerInterval = null;
        this.isFirstTeamAttempt = true;
        
        // Points settings
        this.firstTeamPoints = 10; // points for first team correct answer
        this.passedTeamPoints = 5; // points for passed team correct answer
        
        // Configuration flags
        // Media control state tracking
        this.mediaHasEnded = false;
        this.questionTextRevealed = false;
        this.timerHasStarted = false;
        this.pointsSettingsConfigured = false;
        
        // Rounds and Team Management
        this.currentRound = 1;
        this.rounds = new Map(); // Store round configurations
        this.teamOrder = []; // Current team order for the round
        this.originalTeamPositions = new Map(); // Track original positions
        
        this.initializeEventListeners();
        this.loadDataFromStorage(); // Load saved data first
        this.initializeDefaultTeams(); // Only creates teams if none exist
        this.generateQuestionGrid();
        this.updateScoreboard();
        this.updateDashboard(); // Ensure dashboard is updated after loading
    }

    initializeEventListeners() {
        // Header controls
        this.startQuizHandler = () => this.startQuiz();
        document.getElementById('addQuestionBtn').addEventListener('click', () => this.showAddQuestionModal());
        document.getElementById('bulkAddBtn').addEventListener('click', () => this.showBulkAddModal());
        document.getElementById('startQuizBtn').addEventListener('click', this.startQuizHandler);
        document.getElementById('exportDataBtn').addEventListener('click', () => this.showDataManagementModal());
        document.getElementById('importDataBtn').addEventListener('click', () => this.showDataManagementModal());
        document.getElementById('clearAllBtn').addEventListener('click', () => this.showClearAllModal());
        document.getElementById('resetQuizBtn').addEventListener('click', () => this.resetQuiz());
        document.getElementById('timerSettingsBtn').addEventListener('click', () => this.showTimerSettingsModal());
        document.getElementById('pointsSettingsBtn').addEventListener('click', () => this.showPointsSettingsModal());
        document.getElementById('teamArrangementBtn').addEventListener('click', () => this.showTeamArrangementModal());
        document.getElementById('endQuizBtn').addEventListener('click', () => this.showEndQuizModal());

        // Question grid controls
        document.getElementById('lockAllBtn').addEventListener('click', () => this.lockAllQuestions());
        document.getElementById('unlockAllBtn').addEventListener('click', () => this.unlockAllQuestions());

        // Question display controls
        document.getElementById('revealAnswerBtn').addEventListener('click', () => this.revealAnswer());
        document.getElementById('correctAnswerBtn').addEventListener('click', () => this.markAnswerCorrect());
        document.getElementById('incorrectAnswerBtn').addEventListener('click', () => this.markAnswerIncorrect());
        document.getElementById('closeQuestionBtn').addEventListener('click', () => this.closeQuestion());

        // Fullscreen question controls
        document.getElementById('closeFullscreenBtn').addEventListener('click', () => this.closeFullscreenQuestion());
        document.getElementById('fullscreenRevealAnswerBtn').addEventListener('click', () => this.revealAnswer());
        document.getElementById('fullscreenCorrectAnswerBtn').addEventListener('click', () => this.markAnswerCorrect());
        document.getElementById('fullscreenIncorrectAnswerBtn').addEventListener('click', () => this.markAnswerIncorrect());
        document.getElementById('fullscreenMarkAskedBtn').addEventListener('click', () => this.markCurrentQuestionAsAsked());

        // Fullscreen image controls
        document.getElementById('fullscreenImageClose').addEventListener('click', () => this.hideFullscreenImage());

        // Modal controls
        document.getElementById('closeModalBtn').addEventListener('click', () => this.hideAddQuestionModal());
        document.getElementById('cancelQuestionBtn').addEventListener('click', () => this.hideAddQuestionModal());
        document.getElementById('saveQuestionBtn').addEventListener('click', () => this.saveQuestion());

        // Team management
        document.getElementById('addTeamBtn').addEventListener('click', () => this.showAddTeamModal());
        document.getElementById('closeTeamModalBtn').addEventListener('click', () => this.hideAddTeamModal());
        document.getElementById('cancelTeamBtn').addEventListener('click', () => this.hideAddTeamModal());
        document.getElementById('saveTeamBtn').addEventListener('click', () => this.addTeam());

        // Delete question modal
        document.getElementById('closeDeleteModalBtn').addEventListener('click', () => this.hideDeleteQuestionModal());
        document.getElementById('cancelDeleteBtn').addEventListener('click', () => this.hideDeleteQuestionModal());
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => this.confirmDeleteQuestion());

        // Bulk add modal
        document.getElementById('closeBulkModalBtn').addEventListener('click', () => this.hideBulkAddModal());
        document.getElementById('cancelBulkBtn').addEventListener('click', () => this.hideBulkAddModal());
        document.getElementById('saveBulkBtn').addEventListener('click', () => this.saveBulkQuestions());

        // Clear all modal
        document.getElementById('closeClearModalBtn').addEventListener('click', () => this.hideClearAllModal());
        document.getElementById('cancelClearBtn').addEventListener('click', () => this.hideClearAllModal());
        document.getElementById('confirmClearBtn').addEventListener('click', () => this.confirmClearAll());
        document.getElementById('clearConfirmation').addEventListener('input', (e) => this.validateClearConfirmation(e.target.value));

        // Import data modal
        document.getElementById('closeImportModalBtn').addEventListener('click', () => this.hideDataManagementModal());
        document.getElementById('cancelImportBtn').addEventListener('click', () => this.hideDataManagementModal());
        document.getElementById('confirmImportBtn').addEventListener('click', () => this.confirmImportData());
        document.getElementById('importFile').addEventListener('change', (e) => this.previewImportData(e.target.files[0]));
        document.getElementById('performExportBtn').addEventListener('click', () => this.exportQuizData());

        // Settings
        document.getElementById('autoReveal').addEventListener('change', (e) => {
            this.autoReveal = e.target.checked;
        });
        document.getElementById('soundEnabled').addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
        });

        // Media type selector
        document.querySelectorAll('input[name="mediaType"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                const mediaUploadGroup = document.getElementById('mediaUploadGroup');
                const mediaFile = document.getElementById('mediaFile');
                
                if (e.target.value === 'none') {
                    mediaUploadGroup.style.display = 'none';
                    mediaFile.required = false;
                } else {
                    mediaUploadGroup.style.display = 'block';
                    mediaFile.required = true;
                    mediaFile.accept = this.getAcceptAttribute(e.target.value);
                }
            });
        });

        // Media file preview
        document.getElementById('mediaFile').addEventListener('change', (e) => {
            this.previewMediaFile(e.target.files[0]);
        });

        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideAddQuestionModal();
                this.hideAddTeamModal();
                this.hideDeleteQuestionModal();
                this.hideBulkAddModal();
                this.hideClearAllModal();
                this.hideDataManagementModal();
            }
        });
    }

    initializeDefaultTeams() {
        // Only create default teams if no teams exist (fresh start or after clear all)
        if (this.teams.size === 0) {
            this.teams.set(1, { name: 'Team 1', score: 0, active: true, eliminated: false });
            this.teams.set(2, { name: 'Team 2', score: 0, active: false, eliminated: false });
            this.teams.set(3, { name: 'Team 3', score: 0, active: false, eliminated: false });
            
            // Save the default teams immediately to localStorage
            this.saveDataToStorage();
        }
        
        // Initialize team order if empty
        if (this.teamOrder.length === 0) {
            this.teamOrder = Array.from(this.teams.keys()).sort((a, b) => a - b);
            // If team order was empty and we just set it, save to storage
            if (this.teamOrder.length > 0) {
                this.saveDataToStorage();
            }
        }
        
        this.updateTeamsDisplay();
        this.updateNextTeamDisplay();
    }

    generateQuestionGrid() {
        const grid = document.getElementById('questionGrid');
        grid.innerHTML = '';

        // Get all question numbers and sort them
        const questionNumbers = Array.from(this.questions.keys()).sort((a, b) => a - b);
        
        // If no questions exist, show a placeholder
        if (questionNumbers.length === 0) {
            const placeholder = document.createElement('div');
            placeholder.className = 'no-questions-placeholder';
            placeholder.innerHTML = `
                <div class="placeholder-content">
                    <i class="fas fa-question-circle"></i>
                    <h3>No Questions Added Yet</h3>
                    <p>Click "Add Question" or "Bulk Add" to create your quiz questions.</p>
                    <button class="btn btn-primary" onclick="window.quizAdmin.showAddQuestionModal()">
                        <i class="fas fa-plus"></i> Add First Question
                    </button>
                </div>
            `;
            grid.appendChild(placeholder);
            return;
        }

        // Generate grid items for each question
        questionNumbers.forEach(questionNumber => {
            const questionItem = document.createElement('div');
            const hasQuestion = this.questions.has(questionNumber);
            const isAsked = this.askedQuestions.has(questionNumber);
            const isCorrectlyAnswered = this.correctlyAnsweredQuestions.has(questionNumber);
            
            // Determine the class based on question state
            let questionClass = 'question-item';
            let statusIcon = '';
            
            if (isAsked) {
                if (isCorrectlyAnswered) {
                    questionClass += ' answered-correct';
                    statusIcon = '<div class="status-correct"><i class="fas fa-check"></i></div>';
                } else {
                    questionClass += ' answered-incorrect';
                    statusIcon = '<div class="status-incorrect"><i class="fas fa-times"></i></div>';
                }
            } else if (isCorrectlyAnswered && !isAsked) {
                // Question was answered correctly by audience but not marked as asked
                // Show with special audience correct styling
                questionClass += ' answered-audience-correct';
                statusIcon = '<div class="status-audience-correct"><i class="fas fa-check"></i><span class="team-name-small">Audience</span></div>';
            } else if (this.quizStarted) {
                questionClass += ' available'; // Blue for available questions
                statusIcon = '';
            } else {
                questionClass += ' locked'; // Default locked state
                statusIcon = '';
            }
            
            questionItem.className = questionClass;
            questionItem.dataset.questionNumber = questionNumber;
            
            const question = this.questions.get(questionNumber);
            
            questionItem.innerHTML = `
                <div class="question-actions">
                    <button class="question-action-btn edit" title="Edit Question" onclick="event.stopPropagation(); window.quizAdmin.editQuestion(${questionNumber})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="question-action-btn delete" title="Delete Question" onclick="event.stopPropagation(); window.quizAdmin.showDeleteQuestionModal(${questionNumber})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div class="question-number">${questionNumber}</div>
                <div class="question-points">${question.firstTeamPoints}/${question.passedTeamPoints} pts</div>
                <div class="question-status">${statusIcon}</div>
            `;

            questionItem.addEventListener('click', () => this.selectQuestion(questionNumber));
            grid.appendChild(questionItem);
        });

        // Add floating add button for easy question creation
        const addButton = document.createElement('div');
        addButton.className = 'add-question-float';
        addButton.innerHTML = `
            <button class="btn btn-primary add-question-btn" onclick="window.quizAdmin.showAddQuestionModal()" title="Add New Question">
                <i class="fas fa-plus"></i>
                <span>Add Question</span>
            </button>
        `;
        grid.appendChild(addButton);
        
        // Update grid info
        this.updateGridInfo();
    }

    updateGridInfo() {
        // Add or update grid statistics
        let gridInfo = document.getElementById('gridInfo');
        if (!gridInfo) {
            gridInfo = document.createElement('div');
            gridInfo.id = 'gridInfo';
            gridInfo.className = 'grid-info';
            document.querySelector('.quiz-area .quiz-header').appendChild(gridInfo);
        }
        
        const totalQuestions = this.questions.size;
        const answeredQuestions = this.askedQuestions.size;
        const availableQuestions = totalQuestions - answeredQuestions;
        
        gridInfo.innerHTML = `
            <div class="grid-stats">
                <span class="stat-item">
                    <i class="fas fa-list"></i> Total: ${totalQuestions}
                </span>
                <span class="stat-item">
                    <i class="fas fa-check-circle"></i> Answered: ${answeredQuestions}
                </span>
                <span class="stat-item">
                    <i class="fas fa-clock"></i> Remaining: ${availableQuestions}
                </span>
            </div>
        `;
    }

    selectQuestion(questionNumber) {
        const questionItem = document.querySelector(`[data-question-number="${questionNumber}"]`);
        
        if (questionItem.classList.contains('locked') || questionItem.classList.contains('empty')) {
            this.playSound('error');
            if (questionItem.classList.contains('empty')) {
                this.showNotification('This question slot is empty. Click "Add Question" to create a question for this slot.', 'warning');
            } else {
                this.showNotification('Quiz is not started yet! Click "Start Quiz" to unlock questions.', 'warning');
            }
            return;
        }

        // Check if question exists in data
        if (!this.questions.has(questionNumber)) {
            this.showNotification('This question slot is empty. Click "Add Question" to create a question for this slot.', 'warning');
            this.playSound('error');
            return;
        }

        // Check if question has already been answered
        if (this.askedQuestions.has(questionNumber)) {
            this.showNotification('This question has already been answered! Choose a different question.', 'warning');
            this.playSound('error');
            return;
        }

        // Remove previous selection
        document.querySelectorAll('.question-item.selected').forEach(item => {
            item.classList.remove('selected');
        });

        // Reset tried teams for new question and set starting team
        this.currentQuestionTriedTeams = new Set();
        this.currentTeam = this.nextQuestionTeam; // Use the next question team
        this.questionStartingTeam = this.currentTeam;
        this.questionPassedToAudience = false; // Reset audience flag for new question
        
        // Reset media state tracking for new question
        this.mediaHasEnded = false;
        this.questionTextRevealed = false;
        this.timerHasStarted = false;

        // Update team display to show current team
        document.querySelectorAll('.team-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const currentTeamItem = document.querySelector(`[data-team="${this.currentTeam}"]`);
        if (currentTeamItem) {
            currentTeamItem.classList.add('active');
        }

        // Select current question
        questionItem.classList.add('selected');
        this.currentQuestion = questionNumber;
        this.displayFullscreenQuestion(questionNumber);
        
        // Check if question has media that needs to be played first
        const question = this.questions.get(questionNumber);
        if (question && question.media && (question.mediaType === 'audio' || question.mediaType === 'video')) {
            // For audio/video questions, don't start timer immediately
            // Timer will start when media ends or manually started
            this.showNotification('Play the audio/video first. Timer will start when media finishes or click "Start Timer".', 'info');
        } else {
            // Start timer for first team (text questions and image questions)
            this.startTimer(true);
        }
        
        this.playSound('select');
    }

    openToAudience() {
        // Set current team to "Audience" (use a special value)
        this.currentTeam = 'audience';
        
        // Mark that this question has been passed to audience
        this.questionPassedToAudience = true;
        
        // Stop any running timer for audience questions
        this.stopTimer();
        
        // Update team display to show only "Audience"
        const currentTeamNameElement = document.getElementById('currentTeamName');
        const teamDisplay = document.getElementById('currentTeamDisplay');
        const teamLabel = teamDisplay.querySelector('.team-label');
        const usersIcon = teamDisplay.querySelector('.fas.fa-users');
        
        if (currentTeamNameElement) {
            currentTeamNameElement.textContent = 'Audience';
        }
        
        // Hide the "Current Team:" label and users icon for audience
        if (teamLabel) {
            teamLabel.style.display = 'none';
        }
        if (usersIcon) {
            usersIcon.style.display = 'none';
        }
        
        if (teamDisplay) {
            teamDisplay.style.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
        }
        
        // For audience, only keep "Correct" and "Mark as Asked" buttons
        this.setAudienceControls();
        
        // Show notification
        this.showNotification('Question is now open to the audience! This is a final pass - question will be completed after audience attempt.', 'info');
        this.playSound('select');
    }

    setAudienceControls() {
        const overlay = document.getElementById('fullscreenQuestionOverlay');
        const controls = overlay.querySelector('.question-controls');
        
        // Check if current question has audio/video media
        const question = this.questions.get(this.currentQuestion);
        const hasAudioVideo = question && question.media && (question.mediaType === 'audio' || question.mediaType === 'video');
        
        // Set controls specifically for audience - final pass, no return to teams
        let controlsHTML = `
            <button class="btn btn-primary" id="fullscreenRevealAnswerBtn">
                <i class="fas fa-eye"></i> Reveal Answer
            </button>`;
        
        // Add Start Timer button for audio/video questions
        if (hasAudioVideo) {
            controlsHTML += `
            <button class="btn btn-info" id="fullscreenStartTimerBtn">
                <i class="fas fa-play"></i> Start Timer
            </button>`;
        }
        
        controlsHTML += `
            <button class="btn btn-success" id="fullscreenCorrectAnswerBtn">
                <i class="fas fa-check"></i> Correct (Audience)
            </button>
            <button class="btn btn-danger" id="fullscreenIncorrectAnswerBtn">
                <i class="fas fa-times"></i> Wrong (Audience)
            </button>
            <button class="btn btn-warning" id="fullscreenMarkAskedBtn">
                <i class="fas fa-question"></i> Mark as Asked
            </button>
            <button class="btn btn-secondary" id="fullscreenExitQuestionBtn">
                <i class="fas fa-sign-out-alt"></i> Exit Question
            </button>
        `;
        
        controls.innerHTML = controlsHTML;
        
        // Re-add event listeners for audience controls
        document.getElementById('fullscreenRevealAnswerBtn').addEventListener('click', () => this.revealAnswer());
        document.getElementById('fullscreenCorrectAnswerBtn').addEventListener('click', () => this.markAnswerCorrect());
        document.getElementById('fullscreenIncorrectAnswerBtn').addEventListener('click', () => this.markAnswerIncorrect());
        document.getElementById('fullscreenMarkAskedBtn').addEventListener('click', () => this.markCurrentQuestionAsAsked());
        document.getElementById('fullscreenExitQuestionBtn').addEventListener('click', () => this.exitQuestion());
        
        // Add event listener for Start Timer button if present
        if (hasAudioVideo) {
            document.getElementById('fullscreenStartTimerBtn').addEventListener('click', () => {
                this.manuallyStartTimer();
            });
        }
    }

    displayFullscreenQuestion(questionNumber) {
        const question = this.questions.get(questionNumber);
        if (!question) {
            this.showNotification('Question not found! Please add this question first.', 'error');
            return;
        }

        // Update current team display
        this.updateCurrentTeamDisplay();

        const overlay = document.getElementById('fullscreenQuestionOverlay');
        const questionText = document.getElementById('fullscreenQuestionText');
        const questionMedia = document.getElementById('fullscreenQuestionMedia');
        const questionAnswer = document.getElementById('fullscreenQuestionAnswer');
        const fullscreenQuestionNumber = document.getElementById('fullscreenQuestionNumber');
        const fullscreenQuestionPoints = document.getElementById('fullscreenQuestionPoints');
        const questionBody = overlay.querySelector('.question-body');

        fullscreenQuestionNumber.textContent = questionNumber;
        fullscreenQuestionPoints.textContent = `${question.firstTeamPoints}/${question.passedTeamPoints}`;
        questionText.textContent = question.text;
        questionAnswer.textContent = question.answer;
        questionAnswer.style.display = 'none';

        // Clear previous media
        questionMedia.innerHTML = '';

        // Add media if exists and apply appropriate styling
        if (question.media && question.mediaType !== 'none') {
            this.displayMedia(question.media, question.mediaType, questionMedia);
            questionBody.classList.add('has-media');
            
            // Hide question text initially for audio/video questions
            if (question.mediaType === 'audio' || question.mediaType === 'video') {
                questionText.style.display = 'none';
            }
        } else {
            questionBody.classList.remove('has-media');
            // Ensure question text is visible for non-media questions
            questionText.style.display = 'block';
        }

        // Set default team controls for the new question
        this.setDefaultTeamControls();

        overlay.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // Prevent background scrolling
    }

    setDefaultTeamControls() {
        const overlay = document.getElementById('fullscreenQuestionOverlay');
        const controls = overlay.querySelector('.question-controls');
        
        // Check if current question has audio/video media
        const question = this.questions.get(this.currentQuestion);
        const hasAudioVideo = question && question.media && (question.mediaType === 'audio' || question.mediaType === 'video');
        
        // Set default team controls for new questions
        let controlsHTML = `
            <button class="btn btn-primary" id="fullscreenRevealAnswerBtn">
                <i class="fas fa-eye"></i> Reveal Answer
            </button>`;
        
        // Add Start Timer button for audio/video questions
        if (hasAudioVideo) {
            controlsHTML += `
            <button class="btn btn-info" id="fullscreenStartTimerBtn" 
                    style="animation: pulse 2s infinite; border: 2px solid #ffc107;">
                <i class="fas fa-play"></i> Start Timer (Show Question)
            </button>`;
        }
        
        controlsHTML += `
            <button class="btn btn-success" id="fullscreenCorrectAnswerBtn">
                <i class="fas fa-check"></i> Correct
            </button>
            <button class="btn btn-danger" id="fullscreenIncorrectAnswerBtn">
                <i class="fas fa-times"></i> Incorrect
            </button>
            <button class="btn btn-warning" id="fullscreenMarkAskedBtn">
                <i class="fas fa-question"></i> Mark as Asked
            </button>
        `;
        
        controls.innerHTML = controlsHTML;
        
        // Add event listeners for default controls
        document.getElementById('fullscreenRevealAnswerBtn').addEventListener('click', () => this.revealAnswer());
        document.getElementById('fullscreenCorrectAnswerBtn').addEventListener('click', () => this.markAnswerCorrect());
        document.getElementById('fullscreenIncorrectAnswerBtn').addEventListener('click', () => this.markAnswerIncorrect());
        document.getElementById('fullscreenMarkAskedBtn').addEventListener('click', () => this.markCurrentQuestionAsAsked());
        
        // Add event listener for Start Timer button if present
        if (hasAudioVideo) {
            document.getElementById('fullscreenStartTimerBtn').addEventListener('click', () => {
                this.manuallyStartTimer();
            });
        }
    }

    manuallyStartTimer() {
        
        // Show question text if it's hidden (manual override)
        if (!this.questionTextRevealed) {
            this.showQuestionTextAfterMedia();
        }
        
        // Check if timer is enabled
        if (!this.timerEnabled) {
            this.showNotification('Timer is disabled. Please enable timer in Timer Settings first.', 'warning');
            return;
        }
        
        // Start timer if not already running
        if (!this.isTimerRunning()) {
            this.startTimer(true);
            this.timerHasStarted = true;
            this.showNotification('Timer started manually!', 'success');
            
            // Hide the Start Timer button since timer is now running
            const startTimerBtn = document.getElementById('fullscreenStartTimerBtn');
            if (startTimerBtn) {
                startTimerBtn.style.display = 'none';
            }
        } else {
            this.showNotification('Timer is already running!', 'warning');
        }
    }

    updateCurrentTeamDisplay() {
        const currentTeamNameElement = document.getElementById('currentTeamName');
        const team = this.teams.get(this.currentTeam);
        if (team && currentTeamNameElement) {
            currentTeamNameElement.textContent = team.name;
            
            // Also update the team display styling and restore label/icon for teams
            const teamDisplay = document.getElementById('currentTeamDisplay');
            if (teamDisplay) {
                teamDisplay.className = 'current-team-display';
                teamDisplay.style.background = 'linear-gradient(135deg, #3498db, #2980b9)';
                
                // Show the "Current Team:" label and users icon for teams
                const teamLabel = teamDisplay.querySelector('.team-label');
                const usersIcon = teamDisplay.querySelector('.fas.fa-users');
                if (teamLabel) {
                    teamLabel.style.display = '';
                }
                if (usersIcon) {
                    usersIcon.style.display = '';
                }
            }
        }
    }

    closeFullscreenQuestion() {
        const overlay = document.getElementById('fullscreenQuestionOverlay');
        overlay.style.display = 'none';
        document.body.style.overflow = 'auto'; // Restore scrolling
        
        // Remove selection
        document.querySelectorAll('.question-item.selected').forEach(item => {
            item.classList.remove('selected');
        });
        this.currentQuestion = null;
    }

    displayQuestion(questionNumber) {
        const question = this.questions.get(questionNumber);
        if (!question) {
            this.showNotification('Question not found!', 'error');
            return;
        }

        const questionInfo = document.getElementById('currentQuestionInfo');
        const questionContent = document.getElementById('currentQuestionContent');
        const questionMedia = document.getElementById('currentQuestionMedia');
        const questionAnswer = document.getElementById('currentQuestionAnswer');
        const currentQuestionNumber = document.getElementById('currentQuestionNumber');

        currentQuestionNumber.textContent = questionNumber;
        questionContent.textContent = question.text;
        questionAnswer.textContent = question.answer;
        questionAnswer.style.display = 'none';

        // Clear previous media
        questionMedia.innerHTML = '';

        // Add media if exists
        if (question.media && question.mediaType !== 'none') {
            this.displayMedia(question.media, question.mediaType, questionMedia);
        }

        questionInfo.style.display = 'block';
        questionInfo.scrollIntoView({ behavior: 'smooth' });
    }

    displayMedia(mediaData, mediaType, container) {
        if (!mediaData) {
            console.warn('No media data provided');
            return;
        }

        const mediaPath = this.getMediaPath(mediaData);

        if (mediaType === 'image') {
            const img = document.createElement('img');
            img.src = mediaPath;
            img.alt = 'Question Image';
            
            // Add error handling
            img.onerror = () => {
                console.error('Failed to load image:', mediaPath);
                img.alt = 'Failed to load image';
                img.style.border = '2px dashed #dc3545';
                img.style.padding = '20px';
                img.style.textAlign = 'center';
                img.style.color = '#dc3545';
            };
            
            // Add load success handler
            img.onload = () => {
            };
            
            // Add click handler for fullscreen view
            img.addEventListener('click', () => {
                this.showFullscreenImage(mediaPath, mediaType);
            });
            
            // Add tooltip
            img.title = 'Click to view fullscreen';
            
            container.appendChild(img);
        } else if (mediaType === 'audio') {
            const audioContainer = document.createElement('div');
            audioContainer.className = 'audio-container';
            
            const audio = document.createElement('audio');
            audio.controls = true;
            audio.src = mediaPath;
            audio.id = 'questionAudio';
            
            // Add error handling
            audio.onerror = () => {
                console.error('Failed to load audio:', mediaPath);
                const errorMsg = document.createElement('div');
                errorMsg.textContent = 'Failed to load audio file';
                errorMsg.style.color = '#dc3545';
                errorMsg.style.padding = '10px';
                audioContainer.appendChild(errorMsg);
            };
            
            // Add load success handler
            audio.onloadedmetadata = () => {
            };
            
            const controlsDiv = document.createElement('div');
            controlsDiv.className = 'media-controls';
            controlsDiv.style.marginTop = '10px';
            
            const stopBtn = document.createElement('button');
            stopBtn.className = 'btn btn-warning btn-sm';
            stopBtn.innerHTML = '<i class="fas fa-stop"></i> Stop & Show Question';
            stopBtn.onclick = () => this.stopMediaAndShowQuestion();
            
            controlsDiv.appendChild(stopBtn);
            audioContainer.appendChild(audio);
            audioContainer.appendChild(controlsDiv);
            
            // Add event listeners for audio
            this.setupMediaEventListeners(audio, mediaType);
            
            container.appendChild(audioContainer);
        } else if (mediaType === 'video') {
            const videoContainer = document.createElement('div');
            videoContainer.className = 'video-container';
            
            const video = document.createElement('video');
            video.controls = true;
            video.src = mediaPath;
            video.style.maxWidth = '100%';
            video.id = 'questionVideo';
            
            // Add error handling
            video.onerror = () => {
                console.error('Failed to load video:', mediaPath);
                const errorMsg = document.createElement('div');
                errorMsg.textContent = 'Failed to load video file';
                errorMsg.style.color = '#dc3545';
                errorMsg.style.padding = '10px';
                videoContainer.appendChild(errorMsg);
            };
            
            // Add load success handler
            video.onloadedmetadata = () => {
            };
            
            const controlsDiv = document.createElement('div');
            controlsDiv.className = 'media-controls';
            controlsDiv.style.marginTop = '10px';
            
            const stopBtn = document.createElement('button');
            stopBtn.className = 'btn btn-warning btn-sm';
            stopBtn.innerHTML = '<i class="fas fa-stop"></i> Stop & Show Question';
            stopBtn.onclick = () => this.stopMediaAndShowQuestion();
            stopBtn.style.marginRight = '10px';
            
            const fullscreenBtn = document.createElement('button');
            fullscreenBtn.className = 'btn btn-info btn-sm';
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i> Fullscreen';
            fullscreenBtn.onclick = () => this.showFullscreenImage(mediaPath, mediaType);
            
            controlsDiv.appendChild(stopBtn);
            controlsDiv.appendChild(fullscreenBtn);
            videoContainer.appendChild(video);
            videoContainer.appendChild(controlsDiv);
            
            // Add event listeners for video
            this.setupMediaEventListeners(video, mediaType);
            
            container.appendChild(videoContainer);
        }
    }

    setupMediaEventListeners(mediaElement, mediaType) {
        // Hide question text when media starts playing
        mediaElement.addEventListener('play', () => {
            this.hideQuestionTextDuringMedia();
            this.showNotification(`${mediaType.charAt(0).toUpperCase() + mediaType.slice(1)} is playing. Question will be revealed when finished.`, 'info');
            
            // Add additional notification about manual controls
            setTimeout(() => {
                this.showNotification('Use "Start Timer" button or "Stop & Show Question" if needed during playback.', 'info');
            }, 3000);
        });

        // Show question text when media ends
        mediaElement.addEventListener('ended', () => {
            this.mediaHasEnded = true;
            this.showQuestionTextAfterMedia();
            this.showNotification(`${mediaType.charAt(0).toUpperCase() + mediaType.slice(1)} finished. Timer will start now.`, 'success');
            
            // Start timer after media ends
            if (this.timerEnabled && !this.isTimerRunning()) {
                setTimeout(() => {
                    this.startTimer(true);
                    this.timerHasStarted = true;
                    
                    // Hide the Start Timer button since timer is now running
                    const startTimerBtn = document.getElementById('fullscreenStartTimerBtn');
                    if (startTimerBtn) {
                        startTimerBtn.style.display = 'none';
                    }
                }, 1000); // Small delay to let user read the notification
            } else if (!this.timerEnabled) {
                this.showNotification('Media finished. Timer is disabled - enable in Timer Settings if needed.', 'info');
            } else {
            }
        });

        // Show question text when media is paused (optional - user might want to read question while paused)
        mediaElement.addEventListener('pause', () => {
            // DON'T automatically show question on pause - user might have clicked fullscreen or outside
            // Only show if media has actually ended or user manually requested it
        });

        // Handle media load errors
        mediaElement.addEventListener('error', () => {
            this.showQuestionTextAfterMedia();
            this.showNotification('Media failed to load. Question is now visible.', 'warning');
        });
        
        // Prevent unwanted question revealing on various events
        mediaElement.addEventListener('loadstart', () => {
        });
        
        mediaElement.addEventListener('click', (e) => {
            // Prevent click events from triggering question reveal unless media has ended
            if (!this.mediaHasEnded) {
                e.preventDefault();
            }
        });
        
        // Prevent fullscreen events from triggering question reveal
        mediaElement.addEventListener('fullscreenchange', () => {
        });
        
        mediaElement.addEventListener('webkitfullscreenchange', () => {
        });
    }

    stopMediaAndShowQuestion() {
        // Stop audio if playing
        const audio = document.getElementById('questionAudio');
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        
        // Stop video if playing
        const video = document.getElementById('questionVideo');
        if (video) {
            video.pause();
            video.currentTime = 0;
        }
        
        // Show question text (manual override)
        this.showQuestionTextAfterMedia();
        
        // Start timer if it's enabled and not already running
        if (this.timerEnabled && !this.isTimerRunning()) {
            this.startTimer(true);
            this.timerHasStarted = true;
            this.showNotification('Media stopped. Question is visible and timer started.', 'success');
        } else {
            this.showNotification('Media stopped. Question is now visible.', 'info');
        }
        
        // Hide the Start Timer button since timer is now running or not needed
        const startTimerBtn = document.getElementById('fullscreenStartTimerBtn');
        if (startTimerBtn && this.timerEnabled) {
            startTimerBtn.style.display = 'none';
        }
    }

    hideQuestionTextDuringMedia() {
        const questionText = document.getElementById('fullscreenQuestionText');
        if (questionText) {
            questionText.style.display = 'none'; // Completely hide the question text
        }
    }

    showQuestionTextAfterMedia() {
        const questionText = document.getElementById('fullscreenQuestionText');
        const question = this.questions.get(this.currentQuestion);
        
        if (questionText && question) {
            questionText.style.display = 'block'; // Make sure it's visible
            questionText.style.opacity = '1';
            questionText.style.fontSize = ''; // Reset to CSS default
            questionText.textContent = question.text;
            questionText.style.fontStyle = 'normal';
            questionText.style.color = '#2c3e50';
            this.questionTextRevealed = true;
        }
    }

    isTimerRunning() {
        return this.timerInterval !== null;
    }

    showFullscreenImage(mediaData, mediaType) {
        const overlay = document.getElementById('fullscreenImageOverlay');
        const content = document.getElementById('fullscreenImageContent');
        const questionText = document.getElementById('fullscreenImageQuestion');
        
        // Get current question text
        const currentQuestion = this.questions.get(this.currentQuestion);
        if (currentQuestion) {
            questionText.textContent = `Question #${this.currentQuestion}: ${currentQuestion.text}`;
        }
        
        // Clear previous content
        content.innerHTML = '';
        
        // Add the media
        if (mediaType === 'image') {
            const img = document.createElement('img');
            img.src = this.getMediaPath(mediaData);
            img.alt = 'Question Image - Fullscreen';
            content.appendChild(img);
        } else if (mediaType === 'video') {
            const video = document.createElement('video');
            video.controls = true;
            video.src = this.getMediaPath(mediaData);
            video.autoplay = false;
            content.appendChild(video);
        }
        
        // Show overlay
        overlay.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Add ESC key listener
        this.addFullscreenImageKeyListener();
    }

    hideFullscreenImage() {
        const overlay = document.getElementById('fullscreenImageOverlay');
        overlay.style.display = 'none';
        document.body.style.overflow = '';
        
        // Remove ESC key listener
        this.removeFullscreenImageKeyListener();
    }

    addFullscreenImageKeyListener() {
        this.fullscreenImageKeyHandler = (e) => {
            if (e.key === 'Escape') {
                this.hideFullscreenImage();
            }
        };
        document.addEventListener('keydown', this.fullscreenImageKeyHandler);
    }

    removeFullscreenImageKeyListener() {
        if (this.fullscreenImageKeyHandler) {
            document.removeEventListener('keydown', this.fullscreenImageKeyHandler);
            this.fullscreenImageKeyHandler = null;
        }
    }

    revealAnswer() {
        // Show answer in both displays
        const questionAnswer = document.getElementById('currentQuestionAnswer');
        const fullscreenQuestionAnswer = document.getElementById('fullscreenQuestionAnswer');
        
        if (questionAnswer) {
            questionAnswer.style.display = 'block';
            questionAnswer.classList.add('fade-in');
        }
        
        if (fullscreenQuestionAnswer) {
            fullscreenQuestionAnswer.style.display = 'block';
            fullscreenQuestionAnswer.classList.add('fade-in');
        }
        
        // Mark question as answered
        const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
        if (questionItem) {
            questionItem.classList.add('answered');
            questionItem.querySelector('.question-status').textContent = '✓';
        }
        
        this.playSound('reveal');
        
        if (this.autoReveal) {
            setTimeout(() => {
                this.markAnswerCorrect();
            }, 3000);
        }
    }

    markAnswerCorrect() {
        if (!this.currentQuestion) return;

        const currentTeamNameElement = document.getElementById('currentTeamName');
        const isAudience = currentTeamNameElement && currentTeamNameElement.textContent === 'Audience';
        
        if (isAudience) {
            // Handle audience correct answer - mark as asked and move to next team
            this.askedQuestions.add(this.currentQuestion);
            this.correctlyAnsweredQuestions.add(this.currentQuestion);
            const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
            questionItem.classList.remove('selected', 'available', 'locked');
            questionItem.classList.add('answered-correct');
            
            // Update the status with large tick and "Audience"
            const statusElement = questionItem.querySelector('.question-status');
            statusElement.innerHTML = `<div class="status-correct"><i class="fas fa-check"></i><span class="team-name-small">Audience</span></div>`;
            
            this.playSound('correct');
            this.showNotification('Audience got it right! No points awarded. Question finalized. Moving to next team.', 'info');
            
            this.saveDataToStorage();
            
            // Move to next team in cycle for the next NEW question
            this.moveToNextQuestionTeam();
            this.closeQuestion();
            
            // Reset question-specific tracking for next question
            this.currentQuestionTriedTeams = new Set();
            this.questionStartingTeam = null;
            return;
        }

        const team = this.teams.get(this.currentTeam);
        const question = this.questions.get(this.currentQuestion);
        
        if (team && question) {
            // Check if team is eliminated - no points for eliminated teams
            if (team.eliminated) {
                this.playSound('incorrect');
                this.showNotification(`${team.name} is eliminated and cannot score points!`, 'warning');
                
                // Mark question as answered but don't award points
                this.askedQuestions.add(this.currentQuestion);
                const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
                questionItem.classList.remove('selected', 'available', 'locked');
                questionItem.classList.add('answered-incorrect');
                
                // Update the status
                const statusElement = questionItem.querySelector('.question-status');
                statusElement.innerHTML = `<div class="status-incorrect"><i class="fas fa-ban"></i><span class="team-name-small">${team.name} (Eliminated)</span></div>`;
                
                this.saveDataToStorage();
                this.closeQuestion();
                
                // Reset question-specific tracking for next question
                this.currentQuestionTriedTeams = new Set();
                this.questionStartingTeam = null;
                return;
            }
            
            // Determine points based on whether this is first team or passed team
            const isFirstTeam = this.currentTeam === this.questionStartingTeam;
            const pointsAwarded = isFirstTeam ? 
                (question.firstTeamPoints || this.firstTeamPoints) : 
                (question.passedTeamPoints || this.passedTeamPoints);
            
            team.score += pointsAwarded;
            this.updateScoreboard();
            this.updateTeamsDisplay();
            
            // Mark question as asked and correct
            this.askedQuestions.add(this.currentQuestion);
            this.correctlyAnsweredQuestions.add(this.currentQuestion);
            const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
            questionItem.classList.remove('selected', 'available', 'locked');
            questionItem.classList.add('answered-correct');
            
            // Update the status with large tick and team name
            const statusElement = questionItem.querySelector('.question-status');
            statusElement.innerHTML = `<div class="status-correct"><i class="fas fa-check"></i><span class="team-name-small">${team.name}</span></div>`;
            
            this.playSound('correct');
            this.showNotification(`${team.name} gets ${pointsAwarded} points!`, 'success');
        }

        this.saveDataToStorage(); // Save to localStorage
        this.stopTimer(); // Stop timer when question is answered correctly
        
        // Move to next team in cycle for the next NEW question (not the current team)
        this.moveToNextQuestionTeam();
        this.closeQuestion();
        
        // Reset question-specific tracking for next question
        this.currentQuestionTriedTeams = new Set();
        this.questionStartingTeam = null;
    }

    markAnswerIncorrect() {
        if (!this.currentQuestion) return;

        const currentTeamNameElement = document.getElementById('currentTeamName');
        const isAudience = currentTeamNameElement && currentTeamNameElement.textContent === 'Audience';
        
        if (isAudience) {
            // Handle audience wrong answer - finalize question, mark as asked, and move to next team
            this.askedQuestions.add(this.currentQuestion);
            const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
            questionItem.classList.remove('selected', 'available', 'locked');
            questionItem.classList.add('answered-incorrect');
            
            // Update the status with large red cross and "Audience"
            const statusElement = questionItem.querySelector('.question-status');
            statusElement.innerHTML = `<div class="status-incorrect"><i class="fas fa-times"></i><span class="team-name-small">Audience</span></div>`;
            
            this.playSound('incorrect');
            this.showNotification('Audience got it wrong! Question finalized. Moving to next team.', 'info');
            
            this.saveDataToStorage();
            
            // Move to next team in cycle for the next NEW question
            this.moveToNextQuestionTeam();
            this.closeQuestion();
            
            // Reset question-specific tracking for next question
            this.currentQuestionTriedTeams = new Set();
            this.questionStartingTeam = null;
            return;
        }

        const team = this.teams.get(this.currentTeam);
        
        if (team) {
            this.playSound('incorrect');
            this.showNotification(`${team.name} got it wrong! Would you like to pass to another team?`, 'error');
            
            // Show team passing options
            this.showTeamPassingOptions();
        }
    }

    showTeamPassingOptions() {
        // Add current team to tried teams for this question
        if (!this.currentQuestionTriedTeams) {
            this.currentQuestionTriedTeams = new Set();
        }
        this.currentQuestionTriedTeams.add(this.currentTeam);
        
        const overlay = document.getElementById('fullscreenQuestionOverlay');
        const controls = overlay.querySelector('.question-controls');
        
        // Get teams in cycle order starting from the question starting team
        const availableTeams = this.getAvailableTeamsInCycle();
        
        const hasAvailableTeams = availableTeams.length > 0;
        
        // Hide current controls and show team passing options
        controls.innerHTML = `
            <div class="team-passing-section">
                <h4>${hasAvailableTeams ? 'Choose next team or mark question as complete:' : 'All teams have tried! Open to audience or mark complete:'}</h4>
                <div class="team-options">
                    ${availableTeams.map(([teamId, team]) => 
                        `<button class="btn btn-info team-pass-btn" onclick="window.quizAdmin.passToTeam(${teamId})">
                            <i class="fas fa-arrow-right"></i> Pass to ${team.name}
                        </button>`
                    ).join('')}
                    ${!hasAvailableTeams ? `
                        <button class="btn btn-warning" onclick="window.quizAdmin.openToAudience()">
                            <i class="fas fa-users"></i> Open to Audience
                        </button>
                    ` : ''}
                </div>
                <div class="question-final-actions">
                    <button class="btn btn-danger" id="markQuestionWrongBtn">
                        <i class="fas fa-times"></i> Mark Wrong & Close
                    </button>
                    <button class="btn btn-secondary" id="backToAnswerBtn">
                        <i class="fas fa-arrow-left"></i> Back to Answer
                    </button>
                </div>
            </div>
        `;
        
        // Add event listeners for the new buttons
        document.getElementById('markQuestionWrongBtn').addEventListener('click', () => this.finalizeIncorrectAnswer());
        document.getElementById('backToAnswerBtn').addEventListener('click', () => this.restoreQuestionControls());
    }

    getAvailableTeamsInCycle() {
        // Use current team order if available, otherwise sorted team IDs
        const teamOrder = this.teamOrder.length > 0 ? this.teamOrder : Array.from(this.teams.keys()).sort((a, b) => a - b);
        
        // Filter out eliminated teams first
        const activeTeamIds = teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        // Find the index of the starting team for this question
        const startingTeamIndex = activeTeamIds.indexOf(this.questionStartingTeam || this.currentTeam);
        
        // Create a cycle starting from the next team after the starting team
        const cycledTeams = [];
        for (let i = 1; i < activeTeamIds.length; i++) {
            const nextIndex = (startingTeamIndex + i) % activeTeamIds.length;
            const teamId = activeTeamIds[nextIndex];
            
            // Only include active teams that haven't tried this question yet
            if (!this.currentQuestionTriedTeams.has(teamId)) {
                const team = this.teams.get(teamId);
                if (team && !team.eliminated) {
                    cycledTeams.push([teamId, team]);
                }
            }
        }
        
        return cycledTeams;
    }

    passToTeam(teamId) {
        // Check if team is eliminated
        const team = this.teams.get(teamId);
        if (!team || team.eliminated) {
            this.showNotification('Cannot pass question to eliminated team!', 'warning');
            return;
        }
        
        // Switch to the selected team
        this.currentTeam = teamId;
        
        // If coming from audience, reset audience state and restore team display
        if (this.questionPassedToAudience) {
            // Reset audience flag for current team interaction, but keep history
            // Don't reset this.questionPassedToAudience completely as it's used for tracking
        }
        
        // Update team display in both main interface and fullscreen
        this.updateTeamsDisplay();
        this.updateCurrentTeamDisplay();
        
        // Restore question controls
        this.restoreQuestionControls();
        
        // Start timer for passed team (shorter duration)
        this.startTimer(false);
        
        // Show notification
        this.showNotification(`Question passed to ${team.name}!`, 'info');
        this.playSound('select');
    }

    restoreQuestionControls() {
        const overlay = document.getElementById('fullscreenQuestionOverlay');
        const controls = overlay.querySelector('.question-controls');
        
        // Check if currently dealing with audience or team
        const currentTeamNameElement = document.getElementById('currentTeamName');
        const isCurrentlyAudience = currentTeamNameElement && currentTeamNameElement.textContent === 'Audience';
        
        if (isCurrentlyAudience) {
            // If currently audience, show audience controls (final pass - no return to teams)
            controls.innerHTML = `
                <button class="btn btn-success" id="fullscreenCorrectAnswerBtn">
                    <i class="fas fa-check"></i> Correct (Audience)
                </button>
                <button class="btn btn-danger" id="fullscreenIncorrectAnswerBtn">
                    <i class="fas fa-times"></i> Wrong (Audience)
                </button>
                <button class="btn btn-warning" id="fullscreenMarkAskedBtn">
                    <i class="fas fa-question"></i> Mark as Asked
                </button>
                <button class="btn btn-secondary" id="fullscreenExitQuestionBtn">
                    <i class="fas fa-sign-out-alt"></i> Exit Question
                </button>
            `;
            
            // Re-add event listeners for audience controls
            document.getElementById('fullscreenCorrectAnswerBtn').addEventListener('click', () => this.markAnswerCorrect());
            document.getElementById('fullscreenIncorrectAnswerBtn').addEventListener('click', () => this.markAnswerIncorrect());
            document.getElementById('fullscreenMarkAskedBtn').addEventListener('click', () => this.markCurrentQuestionAsAsked());
            document.getElementById('fullscreenExitQuestionBtn').addEventListener('click', () => this.exitQuestion());
        } else {
            // If currently a team, always show full team controls regardless of audience history
            controls.innerHTML = `
                <button class="btn btn-primary" id="fullscreenRevealAnswerBtn">
                    <i class="fas fa-eye"></i> Reveal Answer
                </button>
                <button class="btn btn-success" id="fullscreenCorrectAnswerBtn">
                    <i class="fas fa-check"></i> Correct
                </button>
                <button class="btn btn-danger" id="fullscreenIncorrectAnswerBtn">
                    <i class="fas fa-times"></i> Incorrect
                </button>
                <button class="btn btn-warning" id="fullscreenMarkAskedBtn">
                    <i class="fas fa-question"></i> Mark as Asked
                </button>
            `;
            
            // Re-add event listeners for team controls
            document.getElementById('fullscreenRevealAnswerBtn').addEventListener('click', () => this.revealAnswer());
            document.getElementById('fullscreenCorrectAnswerBtn').addEventListener('click', () => this.markAnswerCorrect());
            document.getElementById('fullscreenIncorrectAnswerBtn').addEventListener('click', () => this.markAnswerIncorrect());
            document.getElementById('fullscreenMarkAskedBtn').addEventListener('click', () => this.markCurrentQuestionAsAsked());
        }
    }

    finalizeIncorrectAnswer() {
        if (!this.currentQuestion) return;

        // Mark question as asked and incorrect
        this.askedQuestions.add(this.currentQuestion);
        const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
        questionItem.classList.remove('selected', 'available', 'locked');
        questionItem.classList.add('answered-incorrect');
        
        // Update the status with large red cross
        const statusElement = questionItem.querySelector('.question-status');
        statusElement.innerHTML = `<div class="status-incorrect"><i class="fas fa-times"></i><span class="no-answer">No Answer</span></div>`;
        
        this.saveDataToStorage(); // Save to localStorage
        
        // Move to next team in cycle for the next NEW question
        this.moveToNextQuestionTeam();
        this.closeQuestion();
    }

    closeQuestion() {
        document.getElementById('currentQuestionInfo').style.display = 'none';
        
        // Stop timer and reset question-specific tracking
        this.stopTimer();
        this.currentQuestion = null; // Clear current question
        this.currentQuestionTriedTeams = new Set();
        this.questionStartingTeam = null;
        this.questionPassedToAudience = false; // Reset audience flag
        
        this.closeFullscreenQuestion();
    }

    exitQuestion() {
        const currentTeamNameElement = document.getElementById('currentTeamName');
        const isAudience = currentTeamNameElement && currentTeamNameElement.textContent === 'Audience';
        
        if (isAudience) {
            // Handle audience exit - finalize question, mark as asked, and move to next team
            this.askedQuestions.add(this.currentQuestion);
            const questionItem = document.querySelector(`[data-question-number="${this.currentQuestion}"]`);
            questionItem.classList.remove('selected', 'available', 'locked');
            questionItem.classList.add('answered-incorrect');
            
            // Update the status with large red cross and "Audience"
            const statusElement = questionItem.querySelector('.question-status');
            statusElement.innerHTML = `<div class="status-incorrect"><i class="fas fa-times"></i><span class="team-name-small">Audience</span></div>`;
            
            this.playSound('incorrect');
            this.showNotification('Audience exited! Question finalized. Moving to next team.', 'info');
            
            this.saveDataToStorage();
            
            // Move to next team in cycle for the next NEW question
            this.moveToNextQuestionTeam();
            this.closeQuestion();
            
            // Reset question-specific tracking for next question
            this.currentQuestionTriedTeams = new Set();
            this.questionStartingTeam = null;
        } else {
            // Simply close the question without marking it as asked or correct/incorrect for teams
            this.closeQuestion();
            this.showNotification('Question closed without marking', 'info');
        }
    }

    markQuestionAsAsked(questionNumber) {
        if (!this.askedQuestions.has(questionNumber)) {
            this.askedQuestions.add(questionNumber);
            this.generateQuestionGrid(); // Refresh grid to show new state
            this.saveDataToStorage(); // Save to localStorage
            this.showNotification(`Question ${questionNumber} marked as asked`, 'info');
        }
    }

    markCurrentQuestionAsAsked() {
        if (this.currentQuestion) {
            this.markQuestionAsAsked(this.currentQuestion);
            this.saveDataToStorage(); // Save to localStorage
            
            // Move to next team in cycle for the next NEW question
            this.moveToNextQuestionTeam();
            this.closeQuestion();
        }
    }

    nextTeam() {
        
        // Remove active class from current team
        document.querySelectorAll('.team-item').forEach(item => {
            item.classList.remove('active');
        });

        // Find next active team using team order if it exists, otherwise fall back to sorted team IDs
        let teamNumbers = this.teamOrder.length > 0 ? [...this.teamOrder] : Array.from(this.teams.keys()).sort((a, b) => a - b);
        
        // Filter out eliminated teams from the cycling order
        teamNumbers = teamNumbers.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        
        if (teamNumbers.length === 0) {
            // No active teams available
            this.showNotification('No active teams remaining!', 'warning');
            return;
        }
        
        // Ensure current team is still valid and active
        if (!teamNumbers.includes(this.currentTeam)) {
            this.currentTeam = teamNumbers[0];
        } else {
            const currentIndex = teamNumbers.indexOf(this.currentTeam);
            const nextIndex = (currentIndex + 1) % teamNumbers.length;
            this.currentTeam = teamNumbers[nextIndex];
        }
        
        
        // Add active class to next team
        const nextTeamItem = document.querySelector(`[data-team="${this.currentTeam}"]`);
        if (nextTeamItem) {
            nextTeamItem.classList.add('active');
        }

        this.playSound('nextTeam');
    }

    moveToNextQuestionTeam() {
        
        // This advances the team that should get the NEXT NEW question
        // Use the team order if it exists, otherwise fall back to sorted team IDs
        let teamNumbers = this.teamOrder.length > 0 ? [...this.teamOrder] : Array.from(this.teams.keys()).sort((a, b) => a - b);
        
        // Filter out eliminated teams from the cycling order
        teamNumbers = teamNumbers.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        
        if (teamNumbers.length === 0) {
            // No active teams available
            this.nextQuestionTeam = null;
            this.currentTeam = null;
            this.showNotification('No active teams remaining!', 'warning');
            return;
        }
        
        // Ensure current team is still valid and active
        if (!teamNumbers.includes(this.nextQuestionTeam)) {
            this.nextQuestionTeam = teamNumbers[0];
        } else {
            const currentIndex = teamNumbers.indexOf(this.nextQuestionTeam);
            const nextIndex = (currentIndex + 1) % teamNumbers.length;
            this.nextQuestionTeam = teamNumbers[nextIndex];
        }
        
        this.currentTeam = this.nextQuestionTeam;
        
        // Update UI to show the next question team
        document.querySelectorAll('.team-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const nextTeamItem = document.querySelector(`[data-team="${this.currentTeam}"]`);
        if (nextTeamItem) {
            nextTeamItem.classList.add('active');
        }

        this.playSound('nextTeam');
        
        // Update the next team display in the header
        this.updateNextTeamDisplay();
    }

    updateNextTeamDisplay() {
        const nextTeamNameElement = document.getElementById('nextTeamName');
        if (!nextTeamNameElement) return;
        
        if (this.nextQuestionTeam && this.teams.has(this.nextQuestionTeam)) {
            const team = this.teams.get(this.nextQuestionTeam);
            nextTeamNameElement.textContent = team.name;
        } else {
            nextTeamNameElement.textContent = 'No Team';
        }
    }

    lockAllQuestions() {
        document.querySelectorAll('.question-item').forEach(item => {
            item.classList.add('locked');
            item.classList.remove('unlocked');
            item.querySelector('.question-status').textContent = '🔒';
        });
        this.playSound('lock');
        
        // If quiz is currently running, pause it automatically
        if (this.quizStarted) {
            this.quizStarted = false;
            this.playSound('pause');
            this.showNotification('Quiz paused! All questions are now locked.', 'warning');
            
            // Show edit/delete buttons when paused
            document.body.classList.remove('quiz-started');
            
            // Stop any running timer
            this.stopTimer();
            
            // Update pause button
            const pauseBtn = document.getElementById('startQuizBtn');
            pauseBtn.innerHTML = '<i class="fas fa-play"></i> Resume Quiz';
            pauseBtn.classList.remove('btn-warning');
            pauseBtn.classList.add('btn-success');
            
            // Remove old click handler and add new one
            pauseBtn.removeEventListener('click', this.pauseQuizHandler);
            this.resumeQuizHandler = () => this.resumeQuiz();
            pauseBtn.addEventListener('click', this.resumeQuizHandler);
        }
    }

    unlockAllQuestions() {
        document.querySelectorAll('.question-item').forEach(item => {
            item.classList.remove('locked');
            item.classList.add('unlocked');
            item.querySelector('.question-status').textContent = '🔓';
        });
        this.playSound('unlock');
        
        // If quiz is not started, start it automatically
        if (!this.quizStarted) {
            // Validate quiz settings before starting
            if (this.validateQuizSettings()) {
                this.startQuizInternal();
            } else {
                // If settings are invalid, lock the questions back
                this.lockAllQuestionsInternal();
                return;
            }
        }
    }

    // Internal function to unlock questions without triggering quiz start
    unlockAllQuestionsInternal() {
        document.querySelectorAll('.question-item').forEach(item => {
            item.classList.remove('locked');
            item.classList.add('unlocked');
            item.querySelector('.question-status').textContent = '🔓';
        });
    }

    // Internal function to lock questions without triggering quiz pause
    lockAllQuestionsInternal() {
        document.querySelectorAll('.question-item').forEach(item => {
            item.classList.add('locked');
            item.classList.remove('unlocked');
            item.querySelector('.question-status').textContent = '🔒';
        });
    }

    startQuiz() {
        // Validate timer and points settings before starting
        if (!this.validateQuizSettings()) {
            return; // Don't start quiz if settings are invalid
        }

        this.startQuizInternal();
    }

    startQuizInternal() {
        this.quizStarted = true;
        
        // Initialize team cycling with proper order
        this.updateTeamCycling();
        
        this.unlockAllQuestionsInternal();
        this.playSound('start');
        this.showNotification('Quiz started! All questions are now unlocked.', 'success');
        
        // Hide edit/delete buttons during quiz
        document.body.classList.add('quiz-started');
        
        // Update start button
        const startBtn = document.getElementById('startQuizBtn');
        startBtn.innerHTML = '<i class="fas fa-pause"></i> Pause Quiz';
        startBtn.classList.remove('btn-success');
        startBtn.classList.add('btn-warning');
        
        // Remove old click handler and add new one
        startBtn.removeEventListener('click', this.startQuizHandler);
        this.pauseQuizHandler = () => this.pauseQuiz();
        startBtn.addEventListener('click', this.pauseQuizHandler);
    }

    validateQuizSettings() {
        const warnings = [];
        
        // Check if timer settings have been configured
        if (!this.timerSettingsConfigured) {
            warnings.push('Timer settings have not been configured. Please open Timer Settings and configure the timer options.');
        } else if (this.timerEnabled && (this.firstTeamTimer <= 0 || this.passedTeamTimer <= 0)) {
            warnings.push('Timer is enabled but timer values are invalid. Please set proper timer values in Timer Settings.');
        }
        
        // Check if points settings have been configured
        if (!this.pointsSettingsConfigured) {
            warnings.push('Points settings have not been configured. Please open Points Settings and configure the point values.');
        } else if (this.firstTeamPoints <= 0 || this.passedTeamPoints <= 0) {
            warnings.push('Points values are invalid. Please set proper point values in Points Settings.');
        }
        
        // Check if any questions exist
        if (this.questions.size === 0) {
            warnings.push('No questions have been added. Please add some questions before starting the quiz.');
        }
        
        // Check if teams exist
        if (this.teams.size < 2) {
            warnings.push('At least 2 teams are required to start the quiz. Please add more teams.');
        }
        
        if (warnings.length > 0) {
            this.showQuizSettingsWarning(warnings);
            return false;
        }
        
        return true;
    }

    showQuizSettingsWarning(warnings) {
        const warningModal = this.createWarningModal(warnings);
        document.body.appendChild(warningModal);
        
        // Show the modal
        setTimeout(() => {
            warningModal.style.display = 'flex';
        }, 10);
    }

    createWarningModal(warnings) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.id = 'quizSettingsWarningModal';
        modal.style.display = 'none';
        
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-exclamation-triangle"></i> Quiz Settings Warning</h3>
                    <button class="modal-close" onclick="this.parentElement.parentElement.parentElement.style.display='none'; this.parentElement.parentElement.parentElement.remove();">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="warning-message">
                        <p><strong>Please configure the following settings before starting the quiz:</strong></p>
                        <ul>
                            ${warnings.map(warning => `<li>${warning}</li>`).join('')}
                        </ul>
                        <div class="settings-buttons">
                            <button class="btn btn-info" onclick="window.quizAdmin.showTimerSettingsModal(); document.getElementById('quizSettingsWarningModal').style.display='none'; document.getElementById('quizSettingsWarningModal').remove();">
                                <i class="fas fa-clock"></i> Timer Settings
                            </button>
                            <button class="btn btn-info" onclick="window.quizAdmin.showPointsSettingsModal(); document.getElementById('quizSettingsWarningModal').style.display='none'; document.getElementById('quizSettingsWarningModal').remove();">
                                <i class="fas fa-star"></i> Points Settings
                            </button>
                            <button class="btn btn-primary" onclick="window.quizAdmin.showAddQuestionModal(); document.getElementById('quizSettingsWarningModal').style.display='none'; document.getElementById('quizSettingsWarningModal').remove();">
                                <i class="fas fa-plus"></i> Add Question
                            </button>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="this.parentElement.parentElement.parentElement.style.display='none'; this.parentElement.parentElement.parentElement.remove();">
                        OK, I'll Configure Settings
                    </button>
                </div>
            </div>
        `;
        
        return modal;
    }

    pauseQuiz() {
        this.quizStarted = false;
        this.lockAllQuestionsInternal();
        this.playSound('pause');
        this.showNotification('Quiz paused!', 'warning');
        
        // Show edit/delete buttons when paused
        document.body.classList.remove('quiz-started');
        
        // Stop any running timer
        this.stopTimer();
        
        // Update pause button
        const pauseBtn = document.getElementById('startQuizBtn');
        pauseBtn.innerHTML = '<i class="fas fa-play"></i> Resume Quiz';
        pauseBtn.classList.remove('btn-warning');
        pauseBtn.classList.add('btn-success');
        
        // Remove old click handler and add new one
        pauseBtn.removeEventListener('click', this.pauseQuizHandler);
        this.resumeQuizHandler = () => this.resumeQuiz();
        pauseBtn.addEventListener('click', this.resumeQuizHandler);
    }

    resumeQuiz() {
        this.quizStarted = true;
        this.unlockAllQuestionsInternal();
        this.playSound('start');
        this.showNotification('Quiz resumed! All questions are now unlocked.', 'success');
        
        // Hide edit/delete buttons when resumed
        document.body.classList.add('quiz-started');
        
        // Update resume button back to pause
        const resumeBtn = document.getElementById('startQuizBtn');
        resumeBtn.innerHTML = '<i class="fas fa-pause"></i> Pause Quiz';
        resumeBtn.classList.remove('btn-success');
        resumeBtn.classList.add('btn-warning');
        
        // Remove old click handler and add new one
        resumeBtn.removeEventListener('click', this.resumeQuizHandler);
        this.pauseQuizHandler = () => this.pauseQuiz();
        resumeBtn.addEventListener('click', this.pauseQuizHandler);
    }

    resetQuiz() {
        if (confirm('Are you sure you want to reset the quiz? This will clear all scores and reset the question grid.')) {
            // Reset teams (keep existing teams but reset scores and elimination status)
            this.teams.forEach(team => {
                team.score = 0;
                team.eliminated = false;
                team.eliminationRound = null;
            });
            
            // If no teams exist, reinitialize defaults
            if (this.teams.size === 0) {
                this.initializeDefaultTeams();
            }
            
            // Reset asked questions
            this.askedQuestions.clear();
            this.correctlyAnsweredQuestions.clear();
            
            // Reset round data
            this.currentRound = 1;
            this.rounds.clear();
            this.originalTeamPositions.clear();
            
            // Reset team order if empty, otherwise keep current arrangement
            if (this.teamOrder.length === 0) {
                this.teamOrder = Array.from(this.teams.keys()).sort((a, b) => a - b);
            }
            
            // Reset question and team state
            this.currentTeam = this.teamOrder.length > 0 ? this.teamOrder[0] : 1;
            this.nextQuestionTeam = this.currentTeam;
            this.currentQuestion = null;
            this.quizStarted = false;
            this.currentQuestionTriedTeams = new Set();
            this.questionStartingTeam = null;
            this.questionPassedToAudience = false;
            
            // Reset question grid
            this.generateQuestionGrid();
            
            // Update displays
            this.updateScoreboard();
            this.updateTeamsDisplay();
            this.updateDashboard();
            this.updateRoundDisplay();
            this.closeQuestion();
            
            // Save the reset state
            this.saveDataToStorage();
            
            // Reset start button
            const startBtn = document.getElementById('startQuizBtn');
            startBtn.innerHTML = '<i class="fas fa-play"></i> Start Quiz';
            startBtn.onclick = () => this.startQuiz();
            
            this.playSound('reset');
            this.showNotification('Quiz reset successfully! All rounds and team arrangements cleared.', 'success');
        }
    }

    // Timer Methods
    showTimerSettingsModal() {
        // Load current settings
        document.getElementById('firstTeamTimer').value = this.firstTeamTimer;
        document.getElementById('passedTeamTimer').value = this.passedTeamTimer;
        document.getElementById('enableTimer').checked = this.timerEnabled;
        
        document.getElementById('timerSettingsModal').style.display = 'flex';
        
        // Add event listeners for modal buttons
        document.getElementById('closeTimerSettingsModal').onclick = () => this.hideTimerSettingsModal();
        document.getElementById('cancelTimerSettingsBtn').onclick = () => this.hideTimerSettingsModal();
        document.getElementById('saveTimerSettingsBtn').onclick = () => this.saveTimerSettings();
    }

    hideTimerSettingsModal() {
        document.getElementById('timerSettingsModal').style.display = 'none';
    }

    saveTimerSettings() {
        this.firstTeamTimer = parseInt(document.getElementById('firstTeamTimer').value);
        this.passedTeamTimer = parseInt(document.getElementById('passedTeamTimer').value);
        this.timerEnabled = document.getElementById('enableTimer').checked;
        
        // Mark timer settings as configured
        this.timerSettingsConfigured = true;
        
        // Save to localStorage
        this.saveDataToStorage();
        
        this.hideTimerSettingsModal();
        this.showNotification('Timer settings saved!', 'success');
    }

    // Points Settings Modal Methods
    showPointsSettingsModal() {
        // Load current settings
        document.getElementById('firstTeamPoints').value = this.firstTeamPoints;
        document.getElementById('passedTeamPoints').value = this.passedTeamPoints;
        
        document.getElementById('pointsSettingsModal').style.display = 'flex';
        
        // Add event listeners for modal buttons
        document.getElementById('closePointsSettingsModal').onclick = () => this.hidePointsSettingsModal();
        document.getElementById('cancelPointsSettingsBtn').onclick = () => this.hidePointsSettingsModal();
        document.getElementById('savePointsSettingsBtn').onclick = () => this.savePointsSettings();
        document.getElementById('applyPointsToAllBtn').onclick = () => this.applyPointsToAllQuestions();
    }

    hidePointsSettingsModal() {
        document.getElementById('pointsSettingsModal').style.display = 'none';
    }

    savePointsSettings() {
        this.firstTeamPoints = parseInt(document.getElementById('firstTeamPoints').value);
        this.passedTeamPoints = parseInt(document.getElementById('passedTeamPoints').value);
        
        // Mark points settings as configured
        this.pointsSettingsConfigured = true;
        
        // Save to localStorage
        this.saveDataToStorage();
        
        this.hidePointsSettingsModal();
        this.showNotification('Points settings saved!', 'success');
    }

    applyPointsToAllQuestions() {
        if (!confirm('This will update all existing questions to use the current point settings. Are you sure?')) {
            return;
        }

        let updatedCount = 0;
        this.questions.forEach((question, questionNumber) => {
            question.firstTeamPoints = this.firstTeamPoints;
            question.passedTeamPoints = this.passedTeamPoints;
            updatedCount++;
        });

        this.generateQuestionGrid();
        this.saveDataToStorage();
        this.showNotification(`Updated ${updatedCount} questions with new point values!`, 'success');
    }

    // Team Arrangement & Rounds Methods
    showTeamArrangementModal() {
        this.populateTeamPositions();
        this.updateRoundDisplay();
        
        document.getElementById('teamArrangementModal').style.display = 'flex';
        
        // Add event listeners for modal buttons
        document.getElementById('closeTeamArrangementModal').onclick = () => this.hideTeamArrangementModal();
        document.getElementById('cancelArrangementBtn').onclick = () => this.hideTeamArrangementModal();
        document.getElementById('saveArrangementBtn').onclick = () => this.saveTeamArrangement();
        document.getElementById('startNewRoundBtn').onclick = () => this.startNewRound();
        document.getElementById('resetArrangementBtn').onclick = () => this.resetTeamArrangement();
        document.getElementById('randomizeOrderBtn').onclick = () => this.randomizeTeamOrder();
    }

    hideTeamArrangementModal() {
        document.getElementById('teamArrangementModal').style.display = 'none';
    }

    populateTeamPositions() {
        const container = document.getElementById('teamPositions');
        container.innerHTML = '';
        
        // Get current team order or create from teams
        if (this.teamOrder.length === 0) {
            this.teamOrder = Array.from(this.teams.keys()).sort((a, b) => a - b);
        }
        
        // Filter out eliminated teams from the arrangement
        const activeTeamOrder = this.teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        activeTeamOrder.forEach((teamId, position) => {
            const team = this.teams.get(teamId);
            if (!team) return;
            
            const teamDiv = document.createElement('div');
            teamDiv.className = 'team-position-item';
            teamDiv.draggable = true;
            teamDiv.dataset.teamId = teamId;
            teamDiv.dataset.position = position;
            
            // Add special styling for current team
            if (teamId === this.currentTeam) {
                teamDiv.classList.add('current-team');
            }
            
            teamDiv.innerHTML = `
                <div class="position-number">${position + 1}</div>
                <div class="team-info">
                    <div class="team-name">${team.name}</div>
                    <div class="team-score">
                        <i class="fas fa-trophy"></i> ${team.score} points
                    </div>
                </div>
                <div class="drag-handle">
                    <i class="fas fa-grip-vertical"></i>
                </div>
            `;
            
            // Add drag and drop event listeners
            teamDiv.addEventListener('dragstart', (e) => this.handleDragStart(e));
            teamDiv.addEventListener('dragover', (e) => this.handleDragOver(e));
            teamDiv.addEventListener('drop', (e) => this.handleDrop(e));
            teamDiv.addEventListener('dragend', (e) => this.handleDragEnd(e));
            
            container.appendChild(teamDiv);
        });
        
        // Update visual representations
        this.createSeatingChart();
        this.createTeamFlowDiagram();
    }

    handleDragStart(e) {
        e.dataTransfer.setData('text/plain', e.target.dataset.teamId);
        e.target.classList.add('dragging');
    }

    handleDragOver(e) {
        e.preventDefault();
        e.target.closest('.team-position-item')?.classList.add('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        const draggedTeamId = parseInt(e.dataTransfer.getData('text/plain'));
        const targetElement = e.target.closest('.team-position-item');
        
        if (targetElement) {
            const targetTeamId = parseInt(targetElement.dataset.teamId);
            this.swapTeamPositions(draggedTeamId, targetTeamId);
            this.populateTeamPositions();
        }
        
        // Clean up drag classes
        document.querySelectorAll('.team-position-item').forEach(item => {
            item.classList.remove('drag-over', 'dragging');
        });
    }

    handleDragEnd(e) {
        document.querySelectorAll('.team-position-item').forEach(item => {
            item.classList.remove('drag-over', 'dragging');
        });
    }

    swapTeamPositions(teamId1, teamId2) {
        const index1 = this.teamOrder.indexOf(teamId1);
        const index2 = this.teamOrder.indexOf(teamId2);
        
        if (index1 !== -1 && index2 !== -1) {
            [this.teamOrder[index1], this.teamOrder[index2]] = [this.teamOrder[index2], this.teamOrder[index1]];
        }
    }

    resetTeamArrangement() {
        // Reset to original order but only include active (non-eliminated) teams
        this.teamOrder = Array.from(this.teams.keys())
            .filter(teamId => {
                const team = this.teams.get(teamId);
                return team && !team.eliminated;
            })
            .sort((a, b) => a - b);
        this.populateTeamPositions();
        this.showNotification('Team arrangement reset to original order (active teams only)', 'info');
    }

    randomizeTeamOrder() {
        // Only randomize active (non-eliminated) teams
        const activeTeams = this.teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        // Randomize the active teams array
        for (let i = activeTeams.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [activeTeams[i], activeTeams[j]] = [activeTeams[j], activeTeams[i]];
        }
        
        // Update team order with randomized active teams
        this.teamOrder = activeTeams;
        
        this.populateTeamPositions();
        this.updateNextTeamDisplay();
        this.showNotification('Active team order randomized', 'info');
    }

    saveTeamArrangement() {
        // Save current arrangement to the current round
        const roundName = document.getElementById('roundName').value.trim() || `Round ${this.currentRound}`;
        
        this.rounds.set(this.currentRound, {
            name: roundName,
            teamOrder: [...this.teamOrder],
            timestamp: new Date().toISOString(),
            questionsAsked: this.askedQuestions.size
        });
        
        // Update team cycling to use new order and filter out eliminated teams
        this.updateTeamCycling();
        
        // Reset current team to first active team in new order if needed
        const activeTeams = this.teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        if (activeTeams.length > 0 && !activeTeams.includes(this.currentTeam)) {
            this.nextQuestionTeam = activeTeams[0];
            this.currentTeam = activeTeams[0];
        }
        
        this.updateRoundDisplay();
        this.updateTeamsDisplay();
        this.updateDashboard();
        this.updateNextTeamDisplay();
        this.saveDataToStorage();
        
        this.hideTeamArrangementModal();
        this.showNotification(`Team arrangement saved for ${roundName}! Question order updated.`, 'success');
    }

    startNewRound() {
        if (this.askedQuestions.size === 0) {
            this.showNotification('Cannot start a new round without any questions being asked in current round', 'warning');
            return;
        }
        
        // Check if all questions have been answered
        const allQuestions = this.questions.size;
        const completedQuestions = this.askedQuestions.size;
        
        if (completedQuestions >= allQuestions) {
            this.showNotification('All questions have been answered! Cannot start new round. Consider adding more questions or resetting the quiz.', 'warning');
            return;
        }
        
        // Save current round
        this.saveTeamArrangement();
        
        // Start new round
        this.currentRound++;
        document.getElementById('currentRoundNumber').textContent = this.currentRound;
        document.getElementById('headerRoundNumber').textContent = this.currentRound;
        document.getElementById('roundName').value = '';
        
        // DON'T clear asked questions - continue with remaining questions only
        // this.askedQuestions.clear(); // Removed - keep asked questions from previous rounds
        // this.correctlyAnsweredQuestions.clear(); // Removed - keep correctly answered questions
        
        // Reset current question state
        this.currentQuestion = null;
        this.currentQuestionTriedTeams = new Set();
        this.questionStartingTeam = null;
        this.questionPassedToAudience = false;
        
        // Reset next question team to first active (non-eliminated) team in current order
        const activeTeams = this.teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        if (activeTeams.length > 0) {
            this.nextQuestionTeam = activeTeams[0];
            this.currentTeam = activeTeams[0];
        } else {
            this.nextQuestionTeam = null;
            this.currentTeam = null;
            this.showNotification('No active teams available for new round!', 'warning');
        }
        
        // Update question grid to reflect new round state
        this.generateQuestionGrid();
        
        this.updateTeamCycling();
        this.updateRoundDisplay();
        this.updateDashboard();
        this.saveDataToStorage();
        
        // Check how many questions remain
        const totalQuestionsCount = this.questions.size;
        const answeredQuestionsCount = this.askedQuestions.size;
        const remainingQuestions = totalQuestionsCount - answeredQuestionsCount;
        
        this.showNotification(`Round ${this.currentRound} started! ${remainingQuestions} questions remaining.`, 'success');
    }

    updateTeamCycling() {
        
        // Filter active (non-eliminated) teams from current order
        let activeTeamOrder = this.teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        
        // If no active teams in current order, get all active teams
        if (activeTeamOrder.length === 0) {
            activeTeamOrder = Array.from(this.teams.entries())
                .filter(([teamId, team]) => !team.eliminated)
                .map(([teamId]) => teamId)
                .sort((a, b) => a - b);
        }
        
        if (activeTeamOrder.length > 0) {
            // Always reset to the first team in the custom order when team cycling is updated
            // This ensures that team arrangements are immediately applied
            this.nextQuestionTeam = activeTeamOrder[0];
            this.currentTeam = activeTeamOrder[0];
            
            
            // Update UI to show current team
            document.querySelectorAll('.team-item').forEach(item => {
                item.classList.remove('active');
            });
            
            const currentTeamItem = document.querySelector(`[data-team="${this.currentTeam}"]`);
            if (currentTeamItem) {
                currentTeamItem.classList.add('active');
            }
        } else {
            // No active teams available
            this.nextQuestionTeam = null;
            this.currentTeam = null;
            this.showNotification('No active teams remaining for cycling!', 'warning');
        }
    }

    updateRoundDisplay() {
        document.getElementById('currentRoundNumber').textContent = this.currentRound;
        document.getElementById('headerRoundNumber').textContent = this.currentRound;
        
        // Update round name if exists and is different from default
        const currentRoundData = this.rounds.get(this.currentRound);
        if (currentRoundData && currentRoundData.name && currentRoundData.name !== `Round ${this.currentRound}`) {
            document.getElementById('headerRoundName').textContent = ` - ${currentRoundData.name}`;
        } else {
            document.getElementById('headerRoundName').textContent = '';
        }
        
        // Update round history
        this.updateRoundHistory();
    }

    // Dashboard Methods
    toggleDashboard() {
        const panel = document.getElementById('dashboardPanel');
        const icon = document.getElementById('dashboardToggleIcon');
        const floatingIcon = document.getElementById('floatingDashboardIcon');
        const floatingButton = document.querySelector('.dashboard-toggle-floating');
        const body = document.body;
        
        panel.classList.toggle('expanded');
        
        if (panel.classList.contains('expanded')) {
            icon.className = 'fas fa-chevron-left';
            floatingIcon.className = 'fas fa-times';
            floatingButton.classList.add('hidden');
            body.style.marginLeft = '410px';
        } else {
            icon.className = 'fas fa-chevron-right';
            floatingIcon.className = 'fas fa-chart-line';
            floatingButton.classList.remove('hidden');
            body.style.marginLeft = '30px';
        }
    }

    updateDashboard() {
        // Update current round info
        const dashboardCurrentRound = document.getElementById('dashboardCurrentRound');
        const dashboardQuestionsAsked = document.getElementById('dashboardQuestionsAsked');
        const dashboardTeamCount = document.getElementById('dashboardTeamCount');
        const dashboardCurrentRoundName = document.getElementById('dashboardCurrentRoundName');
        
        if (dashboardCurrentRound) dashboardCurrentRound.textContent = this.currentRound;
        if (dashboardQuestionsAsked) dashboardQuestionsAsked.textContent = this.askedQuestions.size;
        if (dashboardTeamCount) dashboardTeamCount.textContent = this.teams.size;
        
        // Update round name
        const currentRoundData = this.rounds.get(this.currentRound);
        const roundName = currentRoundData?.name || `Round ${this.currentRound}`;
        if (dashboardCurrentRoundName) dashboardCurrentRoundName.textContent = roundName;
        
        // Update team visualization
        this.updateDashboardTeamOrder();
        
        // Update performance chart
        this.updatePerformanceChart();
        
        // Update rounds list
        this.updateDashboardRoundsList();
    }

    updateDashboardTeamOrder() {
        const container = document.getElementById('dashboardTeamOrder');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.teams.size === 0) {
            container.innerHTML = '<p class="no-teams">No teams added yet</p>';
            return;
        }
        
        // Get active teams in current team order
        const activeTeamOrder = this.teamOrder.filter(teamId => {
            const team = this.teams.get(teamId);
            return team && !team.eliminated;
        });
        
        // Get eliminated teams 
        const eliminatedTeams = Array.from(this.teams.entries())
            .filter(([,team]) => team.eliminated)
            .map(([teamId]) => teamId);
        
        // Display active teams
        if (activeTeamOrder.length > 0) {
            const activeHeader = document.createElement('div');
            activeHeader.className = 'team-section-header';
            activeHeader.innerHTML = '<h5>Active Teams</h5>';
            container.appendChild(activeHeader);
            
            // Define rank icons for active teams
            const rankIcons = [
                'fas fa-crown',           // 1st place - Crown
                'fas fa-medal',           // 2nd place - Medal  
                'fas fa-trophy',          // 3rd place - Trophy
                'fas fa-star',            // 4th place - Star
                'fas fa-gem',             // 5th place - Gem
                'fas fa-shield-alt',      // 6th place - Shield
                'fas fa-award',           // 7th place - Award
                'fas fa-certificate',     // 8th place - Certificate
                'fas fa-ribbon',          // 9th place - Ribbon
                'fas fa-thumbs-up',       // 10th place - Thumbs up
                'fas fa-heart',           // 11th+ place - Heart
                'fas fa-fire',            // 12th+ place - Fire
                'fas fa-bolt',            // 13th+ place - Bolt
                'fas fa-diamond',         // 14th+ place - Diamond
                'fas fa-magic'            // 15th+ place - Magic
            ];
            
            activeTeamOrder.forEach((teamId, index) => {
                const team = this.teams.get(teamId);
                if (!team) return;
                
                // Get icon for this rank position (cycle through if more teams)
                const iconIndex = index < rankIcons.length ? index : (index % rankIcons.length);
                const rankIcon = rankIcons[iconIndex];
                
                const teamDiv = document.createElement('div');
                teamDiv.className = 'team-visual-item';
                if (teamId === this.currentTeam) {
                    teamDiv.classList.add('active');
                }
                
                teamDiv.innerHTML = `
                    <div class="team-rank-icon rank-${Math.min(index + 1, 3)}">
                        <i class="${rankIcon}"></i>
                    </div>
                    <div class="team-visual-info">
                        <div class="team-visual-name">${team.name}</div>
                        <div class="team-visual-score">${team.score} pts</div>
                    </div>
                `;
                
                container.appendChild(teamDiv);
            });
        }
        
        // Display eliminated teams
        if (eliminatedTeams.length > 0) {
            const eliminatedHeader = document.createElement('div');
            eliminatedHeader.className = 'team-section-header eliminated';
            eliminatedHeader.innerHTML = '<h5>Eliminated Teams</h5>';
            container.appendChild(eliminatedHeader);
            
            eliminatedTeams.forEach((teamId) => {
                const team = this.teams.get(teamId);
                if (!team) return;
                
                const teamDiv = document.createElement('div');
                teamDiv.className = 'team-visual-item eliminated';
                
                teamDiv.innerHTML = `
                    <div class="team-position-badge eliminated">❌</div>
                    <div class="team-visual-name">${team.name}</div>
                    <div class="team-visual-score">${team.score} pts (R${team.eliminationRound})</div>
                `;
                
                container.appendChild(teamDiv);
            });
        }
    }

    updateDashboardRoundsList() {
        const container = document.getElementById('dashboardRoundsList');
        container.innerHTML = '';
        
        if (this.rounds.size === 0) {
            container.innerHTML = '<p class="no-rounds">No previous rounds</p>';
            return;
        }
        
        this.rounds.forEach((roundData, roundNumber) => {
            const roundDiv = document.createElement('div');
            roundDiv.className = 'dashboard-round-item';
            
            const teamNames = roundData.teamOrder.map(teamId => {
                const team = this.teams.get(teamId);
                return team ? team.name : `Team ${teamId}`;
            }).slice(0, 3).join(', ');
            
            const moreTeams = roundData.teamOrder.length > 3 ? ` +${roundData.teamOrder.length - 3}` : '';
            
            roundDiv.innerHTML = `
                <div class="dashboard-round-header">
                    <div class="dashboard-round-name">${roundData.name}</div>
                    <div class="dashboard-round-time">${new Date(roundData.timestamp).toLocaleTimeString()}</div>
                </div>
                <div class="dashboard-round-details">
                    <div>Teams: ${teamNames}${moreTeams}</div>
                    <div>${roundData.questionsAsked} questions asked</div>
                </div>
            `;
            
            roundDiv.onclick = () => this.loadRoundArrangement(roundNumber);
            container.appendChild(roundDiv);
        });
    }

    updatePerformanceChart() {
        const container = document.getElementById('performanceChart');
        if (!container) return;
        
        container.innerHTML = '';
        
        if (this.teams.size === 0) {
            container.innerHTML = `
                <div class="chart-empty-state">
                    <i class="fas fa-chart-bar"></i>
                    <div>No teams available to display performance</div>
                </div>
            `;
            return;
        }
        
        // Get teams sorted by score
        const teamsArray = Array.from(this.teams.entries()).map(([id, team]) => ({
            id: id,
            name: team.name,
            score: team.score,
            eliminated: team.eliminated || false
        }));
        
        // Sort by score (highest first)
        teamsArray.sort((a, b) => b.score - a.score);
        
        // Calculate max score for bar width calculation
        const maxScore = Math.max(...teamsArray.map(team => team.score), 1);
        
        // Generate bars for each team
        teamsArray.forEach((team, index) => {
            const barItem = document.createElement('div');
            barItem.className = 'performance-bar-item';
            
            const barWidth = maxScore > 0 ? (team.score / maxScore) * 100 : 0;
            
            // Determine bar color based on ranking
            let barClass = '';
            if (index === 0 && team.score > 0) barClass = 'first';
            else if (index === 1 && team.score > 0) barClass = 'second';
            else if (index === 2 && team.score > 0) barClass = 'third';
            
            const eliminatedStyle = team.eliminated ? 'opacity: 0.5; filter: grayscale(50%);' : '';
            const eliminatedBadge = team.eliminated ? '<span style="color: #dc3545; font-size: 0.8em;"> ❌</span>' : '';
            
            barItem.innerHTML = `
                <div class="team-label">${team.name}${eliminatedBadge}</div>
                <div class="bar-container" style="${eliminatedStyle}">
                    <div class="performance-bar ${barClass}" style="width: ${barWidth}%"></div>
                </div>
                <div class="score-label">${team.score} pts</div>
            `;
            
            container.appendChild(barItem);
        });
    }

    loadRoundArrangement(roundNumber) {
        const roundData = this.rounds.get(roundNumber);
        if (!roundData) return;
        
        this.teamOrder = [...roundData.teamOrder];
        this.updateTeamCycling();
        this.updateDashboard();
        this.showNotification(`Loaded arrangement from ${roundData.name}`, 'info');
    }

    startNewRoundQuick() {
        if (this.askedQuestions.size === 0) {
            this.showNotification('Cannot start a new round without any questions being asked', 'warning');
            return;
        }
        
        this.startNewRound();
        this.updateDashboard();
    }

    randomizeAllTeams() {
        this.randomizeTeamOrder();
        this.updateDashboard();
        this.showNotification('Teams randomized!', 'info');
    }

    resetToOriginalOrder() {
        this.resetTeamArrangement();
        this.updateDashboard();
        this.showNotification('Team order reset!', 'info');
    }

    // Team Elimination Methods
    eliminateTeam(teamId) {
        const team = this.teams.get(teamId);
        if (!team || team.eliminated) return;
        
        team.eliminated = true;
        team.eliminationRound = this.currentRound;
        
        // Keep team in order but update cycling to skip eliminated teams
        // Don't remove from teamOrder to maintain position for potential reinstatement
        
        // If this was the current team, move to next active team
        if (this.currentTeam === teamId) {
            this.moveToNextQuestionTeam();
        }
        
        // Update next question team if it was the eliminated team
        if (this.nextQuestionTeam === teamId) {
            this.moveToNextQuestionTeam();
        }
        
        this.updateDashboard();
        this.updateTeamsDisplay();
        this.saveDataToStorage();
        this.showNotification(`${team.name} has been eliminated in Round ${this.currentRound}`, 'warning');
    }

    reinstateTeam(teamId) {
        const team = this.teams.get(teamId);
        if (!team || !team.eliminated) return;
        
        team.eliminated = false;
        team.eliminationRound = null;
        
        // Add back to team order at the end
        if (!this.teamOrder.includes(teamId)) {
            this.teamOrder.push(teamId);
        }
        
        this.updateDashboard();
        this.updateTeamsDisplay();
        this.saveDataToStorage();
        this.showNotification(`${team.name} has been reinstated`, 'success');
    }

    autoEliminateLowestScoring(count = 1) {
        const activeTeams = Array.from(this.teams.entries())
            .filter(([id, team]) => !team.eliminated)
            .sort(([,a], [,b]) => a.score - b.score); // Lowest first
        
        const teamsToEliminate = activeTeams.slice(0, Math.min(count, activeTeams.length - 1));
        
        teamsToEliminate.forEach(([teamId, team]) => {
            this.eliminateTeam(teamId);
        });
        
        if (teamsToEliminate.length > 0) {
            this.showNotification(`Eliminated ${teamsToEliminate.length} lowest scoring team(s)`, 'warning');
        }
    }

    // Enhanced Visual Methods
    createSeatingChart() {
        const container = document.getElementById('seatingChart');
        container.innerHTML = '';
        
        if (this.teamOrder.length === 0 && this.teams.size > 0) {
            this.teamOrder = Array.from(this.teams.keys()).sort((a, b) => a - b);
        }
        
        this.teamOrder.forEach((teamId, index) => {
            const team = this.teams.get(teamId);
            if (!team) return;
            
            const seatDiv = document.createElement('div');
            seatDiv.className = 'seat-item';
            
            if (teamId === this.currentTeam) {
                seatDiv.classList.add('active');
            }
            
            const nextTeamIndex = (this.teamOrder.indexOf(this.currentTeam) + 1) % this.teamOrder.length;
            if (teamId === this.teamOrder[nextTeamIndex]) {
                seatDiv.classList.add('next-turn');
            }
            
            seatDiv.innerHTML = `
                <div class="seat-number">${index + 1}</div>
                <div class="seat-team-name">${team.name}</div>
                <div class="seat-score"><i class="fas fa-trophy"></i> ${team.score}</div>
            `;
            
            container.appendChild(seatDiv);
        });
    }

    createTeamFlowDiagram() {
        const container = document.getElementById('teamFlowDiagram');
        container.innerHTML = '';
        
        if (this.teamOrder.length === 0) return;
        
        this.teamOrder.forEach((teamId, index) => {
            const team = this.teams.get(teamId);
            if (!team) return;
            
            const flowDiv = document.createElement('div');
            flowDiv.className = 'flow-team';
            
            if (teamId === this.currentTeam) {
                flowDiv.classList.add('active');
            }
            
            flowDiv.textContent = team.name;
            container.appendChild(flowDiv);
            
            // Add arrow if not last team
            if (index < this.teamOrder.length - 1) {
                const arrow = document.createElement('div');
                arrow.className = 'flow-arrow';
                arrow.innerHTML = '<i class="fas fa-arrow-right"></i>';
                container.appendChild(arrow);
            }
        });
        
        // Add circular arrow back to first team
        if (this.teamOrder.length > 1) {
            const circularArrow = document.createElement('div');
            circularArrow.className = 'flow-arrow';
            circularArrow.innerHTML = '<i class="fas fa-redo"></i>';
            circularArrow.title = 'Back to first team';
            container.appendChild(circularArrow);
        }
    }

    previewArrangement() {
        this.createSeatingChart();
        this.createTeamFlowDiagram();
        this.showNotification('Arrangement preview updated!', 'info');
    }

    updateRoundHistory() {
        const container = document.getElementById('roundHistory');
        container.innerHTML = '';
        
        if (this.rounds.size === 0) {
            container.innerHTML = '<p class="no-rounds">No previous rounds</p>';
            return;
        }
        
        container.innerHTML = '<h5>Round History:</h5>';
        
        this.rounds.forEach((roundData, roundNumber) => {
            const roundDiv = document.createElement('div');
            roundDiv.className = 'round-history-item';
            
            const teamNames = roundData.teamOrder.map(teamId => {
                const team = this.teams.get(teamId);
                return team ? team.name : `Team ${teamId}`;
            }).join(' → ');
            
            roundDiv.innerHTML = `
                <div class="round-header">
                    <strong>${roundData.name}</strong>
                    <small>${new Date(roundData.timestamp).toLocaleTimeString()}</small>
                </div>
                <div class="round-details">
                    <div class="team-order">Order: ${teamNames}</div>
                    <div class="questions-count">${roundData.questionsAsked} questions asked</div>
                </div>
            `;
            
            container.appendChild(roundDiv);
        });
    }

    startTimer(isFirstTeam = true) {
        if (!this.timerEnabled) {
            return;
        }
        
        // Stop any existing timer
        this.stopTimer();
        
        // Set timer duration based on team type
        this.currentTimer = isFirstTeam ? this.firstTeamTimer : this.passedTeamTimer;
        this.isFirstTeamAttempt = isFirstTeam;
        
        
        // Show timer display
        const timerDisplay = document.getElementById('timerDisplay');
        const timerText = document.getElementById('timerText');
        
        if (!timerDisplay || !timerText) {
            console.error('Timer display elements not found!');
            return;
        }
        
        timerDisplay.style.display = 'flex';
        timerDisplay.className = 'timer-display';
        timerText.textContent = this.currentTimer;
        
        
        // Start countdown
        this.timerInterval = setInterval(() => {
            this.currentTimer--;
            timerText.textContent = this.currentTimer;
            
            // Change timer appearance based on remaining time
            if (this.currentTimer <= 5) {
                timerDisplay.className = 'timer-display danger';
            } else if (this.currentTimer <= 10) {
                timerDisplay.className = 'timer-display warning';
            }
            
            // Timer finished
            if (this.currentTimer <= 0) {
                this.stopTimer();
                this.handleTimerExpired();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        // Hide timer display
        const timerDisplay = document.getElementById('timerDisplay');
        if (timerDisplay) {
            timerDisplay.style.display = 'none';
        }
    }

    handleTimerExpired() {
        this.playSound('incorrect');
        this.showNotification('Time is up! Question will be marked as incorrect.', 'warning');
        
        // Automatically mark as incorrect and proceed with team passing logic
        setTimeout(() => {
            this.markAnswerIncorrect();
        }, 1000);
    }

    showAddQuestionModal() {
        // Pre-fill with next available question number
        const nextNumber = this.getNextAvailableQuestionNumber();
        document.getElementById('questionNumber').value = nextNumber;
        
        document.getElementById('addQuestionModal').classList.add('show');
        document.getElementById('questionText').focus(); // Focus on question text instead of number
        this.editingQuestion = null; // Reset editing state
    }

    hideAddQuestionModal() {
        document.getElementById('addQuestionModal').classList.remove('show');
        document.getElementById('questionForm').reset();
        document.getElementById('mediaPreview').innerHTML = '';
        document.getElementById('mediaUploadGroup').style.display = 'none';
    }

    showAddTeamModal() {
        document.getElementById('addTeamModal').classList.add('show');
        document.getElementById('teamName').focus();
    }

    hideAddTeamModal() {
        document.getElementById('addTeamModal').classList.remove('show');
        document.getElementById('teamForm').reset();
    }


    updateQuestionInGrid(questionNumber, question) {
        const questionItem = document.querySelector(`[data-question-number="${questionNumber}"]`);
        if (questionItem) {
            questionItem.querySelector('.question-points').textContent = `${question.firstTeamPoints || this.firstTeamPoints}/${question.passedTeamPoints || this.passedTeamPoints} pts`;
            
            // Add category indicator if exists
            if (question.category) {
                const categorySpan = document.createElement('div');
                categorySpan.className = 'question-category';
                categorySpan.textContent = question.category;
                categorySpan.style.fontSize = '0.7rem';
                categorySpan.style.opacity = '0.8';
                questionItem.appendChild(categorySpan);
            }
        }
    }

    addTeam() {
        const teamName = document.getElementById('teamName').value.trim();
        
        if (!teamName) {
            this.showNotification('Please enter a team name!', 'error');
            return;
        }

        const teamNumber = Math.max(...Array.from(this.teams.keys()), 0) + 1;
        this.teams.set(teamNumber, { 
            name: teamName, 
            score: 0, 
            active: false,
            eliminated: false,
            eliminationRound: null 
        });
        
        // Update team order to include new team
        if (!this.teamOrder.includes(teamNumber)) {
            this.teamOrder.push(teamNumber);
        }
        
        // If this is the first team, set it as current team
        if (this.teams.size === 1) {
            this.currentTeam = teamNumber;
            this.nextQuestionTeam = teamNumber;
        }
        
        this.updateTeamsDisplay();
        this.updateDashboard();
        this.updateNextTeamDisplay();
        this.saveDataToStorage();
        this.hideAddTeamModal();
        this.showNotification(`Team "${teamName}" added successfully!`, 'success');
        
        // Clear the input for next use
        document.getElementById('teamName').value = '';
    }

    updateTeamsDisplay() {
        const teamsList = document.getElementById('teamsList');
        teamsList.innerHTML = '';

        // Define team icons for consistent styling - expanded list
        const teamIcons = [
            'fas fa-user-friends', // Team 1
            'fas fa-users', // Team 2
            'fas fa-user-tag', // Team 3
            'fas fa-user-circle', // Team 4
            'fas fa-user-shield', // Team 5
            'fas fa-user-graduate', // Team 6
            'fas fa-user-tie', // Team 7
            'fas fa-user-ninja', // Team 8
            'fas fa-user-astronaut', // Team 9
            'fas fa-user-secret', // Team 10
            'fas fa-user-cog', // Team 11
            'fas fa-user-edit', // Team 12
            'fas fa-user-check', // Team 13
            'fas fa-user-clock', // Team 14
            'fas fa-user-plus', // Team 15
            'fas fa-user-md', // Team 16
            'fas fa-user-alt', // Team 17
            'fas fa-user-times', // Team 18
            'fas fa-user-lock', // Team 19
            'fas fa-user-crown' // Team 20
        ];

        this.teams.forEach((team, teamNumber) => {
            const teamItem = document.createElement('div');
            teamItem.className = `team-item ${team.active ? 'active' : ''} ${team.eliminated ? 'eliminated' : ''}`;
            teamItem.dataset.team = teamNumber;
            
            // Get icon for this team - cycle through available icons if we have more teams
            const iconIndex = (teamNumber - 1) % teamIcons.length;
            const teamIcon = teamIcons[iconIndex];
            
            const eliminationInfo = team.eliminated ? 
                `<span class="elimination-info">Eliminated R${team.eliminationRound}</span>` : '';
            
            const actionButton = team.eliminated ?
                `<button class="team-reinstate-btn" onclick="event.stopPropagation(); window.quizAdmin.reinstateTeam(${teamNumber})" title="Reinstate Team">
                    <i class="fas fa-undo"></i>
                </button>` :
                `<button class="team-eliminate-btn" onclick="event.stopPropagation(); window.quizAdmin.eliminateTeam(${teamNumber})" title="Eliminate Team">
                    <i class="fas fa-times-circle"></i>
                </button>`;

            teamItem.innerHTML = `
                <div class="team-icon">
                    <i class="${teamIcon}"></i>
                </div>
                <div class="team-info">
                    <span class="team-name" onclick="event.stopPropagation(); window.quizAdmin.editTeamName(${teamNumber})" title="${team.name}">${team.name}</span>
                    <span class="team-score">${team.score}</span>
                    ${eliminationInfo}
                </div>
                <div class="team-actions">
                    ${actionButton}
                    <button class="team-delete-btn" onclick="event.stopPropagation(); window.quizAdmin.showDeleteTeamModal(${teamNumber})" title="Delete Team">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;

            teamItem.addEventListener('click', () => this.selectTeam(teamNumber));
            teamsList.appendChild(teamItem);
        });
    }

    editTeamName(teamNumber) {
        const team = this.teams.get(teamNumber);
        if (!team) return;

        const teamNameElement = document.querySelector(`[data-team="${teamNumber}"] .team-name`);
        const currentName = team.name;
        
        // Create input element
        const input = document.createElement('input');
        input.type = 'text';
        input.value = currentName;
        input.className = 'team-name-input';
        input.style.width = '100%';
        input.style.minWidth = '80px';
        
        // Replace text with input
        teamNameElement.innerHTML = '';
        teamNameElement.appendChild(input);
        teamNameElement.classList.add('editing');
        
        // Focus and select text
        input.focus();
        input.select();
        
        // Handle save on enter or blur
        const saveName = () => {
            const newName = input.value.trim();
            if (newName && newName !== currentName) {
                team.name = newName;
                this.updateTeamsDisplay();
                this.updateScoreboard();
                this.updateDashboard();
                this.saveDataToStorage();
                this.showNotification(`Team renamed to "${newName}"`, 'success');
            } else {
                teamNameElement.textContent = currentName;
                teamNameElement.classList.remove('editing');
            }
        };
        
        input.addEventListener('blur', saveName);
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                saveName();
            } else if (e.key === 'Escape') {
                teamNameElement.textContent = currentName;
                teamNameElement.classList.remove('editing');
            }
        });
    }

    showDeleteQuestionModal(questionNumber) {
        this.questionToDelete = questionNumber;
        document.getElementById('deleteQuestionNumber').textContent = questionNumber;
        document.getElementById('deleteQuestionModal').classList.add('show');
    }

    hideDeleteQuestionModal() {
        document.getElementById('deleteQuestionModal').classList.remove('show');
        this.questionToDelete = null;
    }

    confirmDeleteQuestion() {
        if (!this.questionToDelete) return;

        const questionNumber = this.questionToDelete;
        
        // Remove question from data and asked questions
        this.questions.delete(questionNumber);
        this.askedQuestions.delete(questionNumber);
        
        // Close fullscreen if this question is currently displayed
        if (this.currentQuestion === questionNumber) {
            this.closeFullscreenQuestion();
        }
        
        // Regenerate the entire grid to reflect changes
        this.generateQuestionGrid();
        this.saveDataToStorage(); // Save to localStorage
        
        this.hideDeleteQuestionModal();
        this.showNotification(`Question ${questionNumber} deleted successfully!`, 'success');
        this.playSound('delete');
    }

    editQuestion(questionNumber) {
        const question = this.questions.get(questionNumber);
        if (!question) {
            this.showNotification('Question not found!', 'error');
            return;
        }

        // Set editing state
        this.editingQuestion = questionNumber;
        
        // Populate form with existing question data
        document.getElementById('questionNumber').value = questionNumber;
        document.getElementById('questionText').value = question.text;
        document.getElementById('questionAnswer').value = question.answer;
        document.getElementById('questionCategory').value = question.category || '';
        
        // Set media type
        const mediaType = question.mediaType || 'none';
        document.querySelector(`input[name="mediaType"][value="${mediaType}"]`).checked = true;
        
        // Show media upload if needed
        const mediaUploadGroup = document.getElementById('mediaUploadGroup');
        if (mediaType !== 'none') {
            mediaUploadGroup.style.display = 'block';
            document.getElementById('mediaFile').required = false; // Not required for editing
        } else {
            mediaUploadGroup.style.display = 'none';
        }
        
        // Show existing media if available
        if (question.media && question.mediaType !== 'none') {
            const preview = document.getElementById('mediaPreview');
            preview.innerHTML = '';
            this.displayMedia(question.media, question.mediaType, preview);
        } else {
            document.getElementById('mediaPreview').innerHTML = '';
        }
        
        document.getElementById('addQuestionModal').classList.add('show');
        document.getElementById('questionText').focus();
    }

    saveQuestion() {
        let questionNumber = parseInt(document.getElementById('questionNumber').value);
        const questionText = document.getElementById('questionText').value.trim();
        const questionAnswer = document.getElementById('questionAnswer').value.trim();
        const mediaType = document.querySelector('input[name="mediaType"]:checked').value;
        const mediaFile = document.getElementById('mediaFile').files[0];
        const category = document.getElementById('questionCategory').value.trim();

        if (!questionText || !questionAnswer) {
            this.showNotification('Please fill in all required fields!', 'error');
            return;
        }

        // Auto-generate question number if not provided or invalid
        if (!questionNumber || questionNumber < 1) {
            questionNumber = this.getNextAvailableQuestionNumber();
            document.getElementById('questionNumber').value = questionNumber;
        }

        // Check if question already exists (for new questions)
        if (this.questions.has(questionNumber) && !this.editingQuestion) {
            if (!confirm(`Question ${questionNumber} already exists. Do you want to replace it?`)) {
                return;
            }
        }

        const question = {
            text: questionText,
            answer: questionAnswer,
            firstTeamPoints: this.firstTeamPoints,
            passedTeamPoints: this.passedTeamPoints,
            category: category,
            mediaType: mediaType,
            media: this.questions.get(questionNumber)?.media || null // Preserve existing media if no new file
        };

        // Handle media upload
        if (mediaFile && mediaType !== 'none') {
            // Store the media file as base64 for immediate use, and also store the filename for reference
            this.saveMediaFileToAssets(mediaFile, mediaType, questionNumber).then(fileReference => {
                question.media = fileReference;
                this.questions.set(questionNumber, question);
                this.generateQuestionGrid();
                this.saveDataToStorage();
                this.hideAddQuestionModal();
                this.showNotification(`Question ${questionNumber} saved successfully!`, 'success');
                this.editingQuestion = null;
            }).catch(error => {
                this.showNotification(`Error saving media file: ${error.message}`, 'error');
            });
        } else if (mediaType !== 'none') {
            // Check if user wants to reference an existing file
            const mediaReference = document.getElementById('mediaReference').value.trim();
            if (mediaReference) {
                // Validate the file reference
                const validatedPath = this.validateMediaReference(mediaReference, mediaType);
                if (validatedPath) {
                    question.media = validatedPath;
                    this.questions.set(questionNumber, question);
                    this.generateQuestionGrid();
                    this.saveDataToStorage();
                    this.hideAddQuestionModal();
                    this.showNotification(`Question ${questionNumber} saved with media reference!`, 'success');
                    this.editingQuestion = null;
                } else {
                    this.showNotification('Invalid media file reference. Please check the file path.', 'error');
                    return;
                }
            } else {
                this.showNotification('Please upload a file or provide a media reference.', 'error');
                return;
            }
        } else {
            this.questions.set(questionNumber, question);
            this.generateQuestionGrid();
            this.saveDataToStorage();
            this.hideAddQuestionModal();
            this.showNotification(`Question ${questionNumber} saved successfully!`, 'success');
            this.editingQuestion = null;
        }
    }

    getNextAvailableQuestionNumber() {
        if (this.questions.size === 0) return 1;
        
        const existingNumbers = Array.from(this.questions.keys()).sort((a, b) => a - b);
        
        // Find the first gap in the sequence
        for (let i = 0; i < existingNumbers.length; i++) {
            if (existingNumbers[i] !== i + 1) {
                return i + 1;
            }
        }
        
        // If no gaps, return the next number
        return existingNumbers[existingNumbers.length - 1] + 1;
    }

    showDeleteTeamModal(teamNumber) {
        const team = this.teams.get(teamNumber);
        if (!team) return;

        // Don't allow deleting the last team
        if (this.teams.size <= 1) {
            this.showNotification('Cannot delete the last team!', 'error');
            return;
        }

        this.teamToDelete = teamNumber;
        
        // Create a simple confirmation dialog
        if (confirm(`Are you sure you want to delete "${team.name}"? This action cannot be undone.`)) {
            this.confirmDeleteTeam();
        } else {
            this.teamToDelete = null;
        }
    }

    confirmDeleteTeam() {
        if (!this.teamToDelete) return;

        const teamNumber = this.teamToDelete;
        const team = this.teams.get(teamNumber);
        
        if (!team) return;

        // Remove team from data
        this.teams.delete(teamNumber);
        
        // Remove team from team order
        this.teamOrder = this.teamOrder.filter(id => id !== teamNumber);
        
        // If this was the current or next question team, reassign
        if (this.currentTeam === teamNumber || this.nextQuestionTeam === teamNumber) {
            const remainingTeams = Array.from(this.teams.keys()).sort((a, b) => a - b);
            if (remainingTeams.length > 0) {
                this.currentTeam = remainingTeams[0];
                this.nextQuestionTeam = remainingTeams[0];
                
                // Update team order if empty
                if (this.teamOrder.length === 0) {
                    this.teamOrder = remainingTeams;
                }
            } else {
                this.currentTeam = null;
                this.nextQuestionTeam = null;
                this.teamOrder = [];
            }
        }
        
        // Update displays
        this.updateTeamsDisplay();
        this.updateScoreboard();
        this.updateDashboard();
        this.updateNextTeamDisplay();
        this.saveDataToStorage();
        
        this.showNotification(`Team "${team.name}" deleted successfully!`, 'success');
        this.playSound('delete');
        this.teamToDelete = null;
    }

    selectTeam(teamNumber) {
        // Remove active class from all teams
        document.querySelectorAll('.team-item').forEach(item => {
            item.classList.remove('active');
        });

        // Set new active team
        this.teams.forEach((team, num) => {
            team.active = (num === teamNumber);
        });

        this.currentTeam = teamNumber;
        this.updateTeamsDisplay();
        this.playSound('select');
    }

    updateScoreboard() {
        const scoreboard = document.getElementById('scoreboard');
        scoreboard.innerHTML = '';

        // Add team management header
        const managementHeader = document.createElement('div');
        managementHeader.className = 'scoreboard-header';
        managementHeader.innerHTML = `
            <h3><i class="fas fa-trophy"></i> Team Scoreboard</h3>
            <div class="team-management-buttons">
                <button class="btn btn-sm btn-success" onclick="window.quizAdmin.showAddTeamModal()" title="Add New Team">
                    <i class="fas fa-plus"></i>
                </button>
                <button class="btn btn-sm btn-warning" onclick="window.quizAdmin.autoEliminateLowestScoring(1)" title="Eliminate Lowest Scoring Team">
                    <i class="fas fa-user-minus"></i>
                </button>
            </div>
        `;
        scoreboard.appendChild(managementHeader);

        // Sort teams by score (descending), but show eliminated teams separately
        const activeTeams = Array.from(this.teams.entries())
            .filter(([,team]) => !team.eliminated)
            .sort(([,a], [,b]) => b.score - a.score);
            
        const eliminatedTeams = Array.from(this.teams.entries())
            .filter(([,team]) => team.eliminated)
            .sort(([,a], [,b]) => b.score - a.score);

        // Display active teams
        if (activeTeams.length > 0) {
            const activeHeader = document.createElement('div');
            activeHeader.className = 'score-section-header';
            activeHeader.innerHTML = '<h4>Active Teams</h4>';
            scoreboard.appendChild(activeHeader);

            activeTeams.forEach(([teamNumber, team], index) => {
                const scoreItem = document.createElement('div');
                scoreItem.className = 'score-item active-team';
                
                // Define team icons for scoreboard
                const teamIcons = [
                    'fas fa-user-friends', 'fas fa-users', 'fas fa-user-tag', 'fas fa-user-circle',
                    'fas fa-user-shield', 'fas fa-user-graduate', 'fas fa-user-tie', 'fas fa-user-ninja',
                    'fas fa-user-astronaut', 'fas fa-user-secret', 'fas fa-user-cog', 'fas fa-user-edit',
                    'fas fa-user-check', 'fas fa-user-clock', 'fas fa-user-plus', 'fas fa-user-md',
                    'fas fa-user-alt', 'fas fa-user-times', 'fas fa-user-lock', 'fas fa-user-crown'
                ];
                
                const iconIndex = (teamNumber - 1) % teamIcons.length;
                const teamIcon = teamIcons[iconIndex];
                
                scoreItem.innerHTML = `
                    <div class="team-rank-info">
                        <div class="rank-icon">
                            <i class="${teamIcon}"></i>
                        </div>
                        <div class="team-details">
                            <div class="team-name-row">
                                <span class="team-name">${team.name}</span>
                            </div>
                            <div class="team-score-row">
                                <span class="score">${team.score} pts</span>
                            </div>
                        </div>
                    </div>
                    <div class="team-actions">
                        <button class="btn btn-xs btn-danger" onclick="window.quizAdmin.eliminateTeam(${teamNumber})" title="Eliminate">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `;
                
                scoreboard.appendChild(scoreItem);
            });
        }

        // Display eliminated teams
        if (eliminatedTeams.length > 0) {
            const eliminatedHeader = document.createElement('div');
            eliminatedHeader.className = 'score-section-header eliminated';
            eliminatedHeader.innerHTML = '<h4>Eliminated Teams</h4>';
            scoreboard.appendChild(eliminatedHeader);

            eliminatedTeams.forEach(([teamNumber, team]) => {
                const scoreItem = document.createElement('div');
                scoreItem.className = 'score-item eliminated-team';
                
                // Define team icons for scoreboard
                const teamIcons = [
                    'fas fa-user-friends', 'fas fa-users', 'fas fa-user-tag', 'fas fa-user-circle',
                    'fas fa-user-shield', 'fas fa-user-graduate', 'fas fa-user-tie', 'fas fa-user-ninja',
                    'fas fa-user-astronaut', 'fas fa-user-secret', 'fas fa-user-cog', 'fas fa-user-edit',
                    'fas fa-user-check', 'fas fa-user-clock', 'fas fa-user-plus', 'fas fa-user-md',
                    'fas fa-user-alt', 'fas fa-user-times', 'fas fa-user-lock', 'fas fa-user-crown'
                ];
                
                const iconIndex = (teamNumber - 1) % teamIcons.length;
                const teamIcon = teamIcons[iconIndex];
                
                scoreItem.innerHTML = `
                    <div class="team-rank-info">
                        <div class="rank-icon eliminated">
                            <i class="${teamIcon}"></i>
                        </div>
                        <div class="team-details">
                            <div class="team-name-row">
                                <span class="team-name">${team.name}</span>
                                <span class="elimination-round">R${team.eliminationRound}</span>
                            </div>
                            <div class="team-score-row">
                                <span class="score">${team.score} pts</span>
                            </div>
                        </div>
                    </div>
                    <div class="team-actions">
                        <button class="btn btn-xs btn-success" onclick="window.quizAdmin.reinstateTeam(${teamNumber})" title="Reinstate">
                            <i class="fas fa-undo"></i>
                        </button>
                    </div>
                `;
                
                scoreboard.appendChild(scoreItem);
            });
        }

        if (activeTeams.length === 0 && eliminatedTeams.length === 0) {
            scoreboard.innerHTML = '<div class="no-teams-message">No teams added yet. Click the + button to add teams.</div>';
        }
        
        // Update dashboard as well
        this.updateDashboard();
    }

    previewMediaFile(file) {
        if (!file) return;

        const preview = document.getElementById('mediaPreview');
        preview.innerHTML = '';

        const reader = new FileReader();
        reader.onload = (e) => {
            const mediaType = document.querySelector('input[name="mediaType"]:checked').value;
            
            if (mediaType === 'image') {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.alt = 'Preview';
                preview.appendChild(img);
            } else if (mediaType === 'audio') {
                const audio = document.createElement('audio');
                audio.controls = true;
                audio.src = e.target.result;
                preview.appendChild(audio);
            } else if (mediaType === 'video') {
                const video = document.createElement('video');
                video.controls = true;
                video.src = e.target.result;
                video.style.maxWidth = '100%';
                preview.appendChild(video);
            }
        };
        reader.readAsDataURL(file);
    }

    getAcceptAttribute(mediaType) {
        switch (mediaType) {
            case 'image': return 'image/*';
            case 'audio': return 'audio/*';
            case 'video': return 'video/*';
            default: return '*';
        }
    }

    validateMediaReference(reference, mediaType) {
        // Clean up the reference
        let cleanReference = reference.trim();
        
        // If it's a URL, return as-is
        if (cleanReference.startsWith('http://') || cleanReference.startsWith('https://')) {
            return cleanReference;
        }
        
        // If it's already a proper assets path, return as-is
        if (cleanReference.startsWith('assets/')) {
            return cleanReference;
        }
        
        // Get file extension
        const extension = cleanReference.toLowerCase().split('.').pop();
        
        // Validate extension matches media type
        const validExtensions = {
            'image': ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'],
            'audio': ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'],
            'video': ['mp4', 'avi', 'mov', 'webm', 'mkv', 'wmv']
        };
        
        if (!validExtensions[mediaType] || !validExtensions[mediaType].includes(extension)) {
            return null; // Invalid extension for media type
        }
        
        // If it's just a filename, construct the proper assets path
        if (!cleanReference.includes('/')) {
            return `assets/${mediaType}s/${cleanReference}`;
        }
        
        // If it contains a path but doesn't start with assets/, assume it's relative to assets
        if (!cleanReference.startsWith('assets/')) {
            return `assets/${cleanReference}`;
        }
        
        return cleanReference;
    }

    // File management functions for assets
    async saveMediaFileToAssets(file, mediaType, questionNumber) {
        return new Promise((resolve, reject) => {
            try {
                // Generate a simple filename that can be referenced
                const timestamp = Date.now();
                const originalName = file.name.split('.').slice(0, -1).join('.');
                const extension = file.name.split('.').pop();
                const fileName = `q${questionNumber}_${originalName}_${timestamp}.${extension}`;
                
                const reader = new FileReader();
                reader.onload = (e) => {
                    // Store as base64 for immediate use in the application
                    const base64Data = e.target.result;
                    
                    // Create download with the suggested filename for user organization
                    const link = document.createElement('a');
                    link.href = base64Data;
                    link.download = fileName;
                    link.style.display = 'none';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    
                    // Show helpful notification
                    this.showNotification(
                        `File downloaded as "${fileName}". You can save it to assets/${mediaType}s/ for organization.`,
                        'info',
                        6000
                    );
                    
                    // Return base64 data for immediate use, but also suggest the file reference
                    resolve(base64Data);
                };
                reader.onerror = () => reject(new Error('Failed to read file'));
                reader.readAsDataURL(file);
                
            } catch (error) {
                reject(error);
            }
        });
    }

    showMediaSaveInstructions(fileName, mediaType, assetPath) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); display: flex; align-items: center;
            justify-content: center; z-index: 10000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; padding: 30px; border-radius: 10px;
            max-width: 500px; text-align: center; box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        `;
        
        content.innerHTML = `
            <h3 style="color: #007bff; margin-bottom: 20px;">
                <i class="fas fa-info-circle"></i> Media File Instructions
            </h3>
            <div style="text-align: left; background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
                <p><strong>File downloaded:</strong> <code>${fileName}</code></p>
                <p><strong>Move it to:</strong> <code>${assetPath}</code></p>
            </div>
            <div style="background: #e8f4ff; padding: 15px; border-radius: 5px; margin: 15px 0; text-align: left;">
                <h4 style="margin-top: 0;">Steps:</h4>
                <ol style="margin: 10px 0;">
                    <li>Find the downloaded file in your Downloads folder</li>
                    <li>Move/copy it to: <strong>quiz/assets/${mediaType}/</strong></li>
                    <li>Your media will work immediately in the quiz!</li>
                </ol>
            </div>
            <div style="margin-top: 20px;">
                <button id="closeInstructionsBtn" class="btn btn-primary" style="margin-right: 10px;">
                    Got it!
                </button>
                <button id="showAssetsBtn" class="btn btn-secondary">
                    Show me my assets folder
                </button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        // Event listeners
        document.getElementById('closeInstructionsBtn').onclick = () => {
            document.body.removeChild(modal);
        };
        
        document.getElementById('showAssetsBtn').onclick = () => {
            // Open file manager to assets directory (this might not work in all browsers)
            window.open('.', '_blank');
            document.body.removeChild(modal);
        };
        
        // Close on background click
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
        
        // Auto-close after 15 seconds
        setTimeout(() => {
            if (document.body.contains(modal)) {
                document.body.removeChild(modal);
            }
        }, 15000);
    }

    getMediaPath(fileName) {
        // If fileName is empty or null, return null
        if (!fileName) {
            return null;
        }
        
        // If fileName starts with 'data:', it's a base64 encoded file - return as is
        if (fileName.startsWith('data:')) {
            return fileName;
        }
        
        // If fileName starts with 'http', it's an external URL - return as is
        if (fileName.startsWith('http')) {
            return fileName;
        }
        
        // If fileName already contains 'assets/', it's already a proper path
        if (fileName.includes('assets/')) {
            return fileName;
        }
        
        // If it's just a filename, try to determine the subdirectory
        const extension = fileName.toLowerCase().split('.').pop();
        let subdirectory = '';
        
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(extension)) {
            subdirectory = 'images';
        } else if (['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(extension)) {
            subdirectory = 'audio';
        } else if (['mp4', 'avi', 'mov', 'webm', 'mkv', 'wmv'].includes(extension)) {
            subdirectory = 'video';
        }
        
        // Construct the full path
        if (subdirectory) {
            return `assets/${subdirectory}/${fileName}`;
        } else {
            // Fallback to assets root if file type is unknown
            return `assets/${fileName}`;
        }
    }

    // Helper function to create a media organization tool
    showMediaOrganizationTool() {
        let hasBase64Media = false;
        const questionsWithBase64 = [];

        this.questions.forEach((question, questionNumber) => {
            if (question.media && question.media.startsWith('data:')) {
                hasBase64Media = true;
                questionsWithBase64.push({
                    number: questionNumber,
                    text: question.text.substring(0, 50) + '...',
                    mediaType: question.mediaType
                });
            }
        });

        if (hasBase64Media) {
            this.showMediaOrganizationModal(questionsWithBase64);
        } else {
            this.showAssetDirectoryGuide();
        }
    }

    showMediaOrganizationModal(questionsWithBase64) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); display: flex; align-items: center;
            justify-content: center; z-index: 10000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; padding: 30px; border-radius: 10px;
            max-width: 600px; max-height: 80vh; overflow-y: auto;
        `;
        
        content.innerHTML = `
            <h3 style="color: #007bff; margin-bottom: 20px;">
                <i class="fas fa-folder-open"></i> Media Organization Tool
            </h3>
            <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <p><strong>Found ${questionsWithBase64.length} questions with embedded media files</strong></p>
                <p>These files are currently stored as embedded data. You can download them and organize them in the assets directory for better performance.</p>
            </div>
            
            <div style="margin-bottom: 20px;">
                <h4>Questions with embedded media:</h4>
                <div style="max-height: 200px; overflow-y: auto; border: 1px solid #ddd; padding: 10px;">
                    ${questionsWithBase64.map(q => `
                        <div style="padding: 5px; border-bottom: 1px solid #eee;">
                            <strong>Q${q.number}:</strong> ${q.text} 
                            <span style="background: #e7f3ff; padding: 2px 6px; border-radius: 3px; font-size: 12px;">
                                ${q.mediaType}
                            </span>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div style="background: #e8f4ff; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">Asset Directory Structure:</h4>
                <pre style="margin: 0; font-family: monospace; font-size: 14px;">quiz/
└── assets/
    ├── images/  (jpg, png, gif, webp, svg, bmp)
    ├── audio/   (mp3, wav, ogg, m4a, aac, flac)
    └── video/   (mp4, avi, mov, webm, mkv, wmv)</pre>
            </div>
            
            <div style="text-align: center;">
                <button id="downloadAllMediaBtn" class="btn btn-success" style="margin-right: 10px;">
                    <i class="fas fa-download"></i> Download All Media Files
                </button>
                <button id="closeOrgModalBtn" class="btn btn-secondary">
                    <i class="fas fa-times"></i> Close
                </button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        // Event listeners
        document.getElementById('downloadAllMediaBtn').onclick = () => {
            this.downloadAllBase64Media();
            document.body.removeChild(modal);
        };
        
        document.getElementById('closeOrgModalBtn').onclick = () => {
            document.body.removeChild(modal);
        };
        
        // Close on background click
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
    }

    showAssetDirectoryGuide() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); display: flex; align-items: center;
            justify-content: center; z-index: 10000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; padding: 30px; border-radius: 10px;
            max-width: 500px; text-align: center;
        `;
        
        content.innerHTML = `
            <h3 style="color: #28a745; margin-bottom: 20px;">
                <i class="fas fa-check-circle"></i> Media Files Organized!
            </h3>
            <p>No embedded media files found. All your media is already organized!</p>
            
            <div style="background: #e8f4ff; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: left;">
                <h4 style="margin-top: 0;">Asset Directory Structure:</h4>
                <pre style="margin: 0; font-family: monospace; font-size: 14px;">quiz/
└── assets/
    ├── images/  (for image files)
    ├── audio/   (for audio files)
    └── video/   (for video files)</pre>
            </div>
            
            <p style="color: #666; font-size: 14px;">
                When you add new questions with media, the files will be downloaded and you can organize them in these folders.
            </p>
            
            <button id="closeGuideBtn" class="btn btn-primary">
                <i class="fas fa-check"></i> Got it!
            </button>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        document.getElementById('closeGuideBtn').onclick = () => {
            document.body.removeChild(modal);
        };
        
        // Close on background click
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
    }

    downloadAllBase64Media() {
        let downloadCount = 0;
        const downloadInstructions = [];
        
        this.questions.forEach((question, questionNumber) => {
            if (question.media && question.media.startsWith('data:')) {
                const timestamp = Date.now() + downloadCount * 100; // Stagger downloads
                const extension = this.getExtensionFromDataURL(question.media);
                const fileName = `q${questionNumber}_media_${timestamp}.${extension}`;
                const targetPath = `assets/${question.mediaType}/${fileName}`;
                
                // Create download link
                const link = document.createElement('a');
                link.href = question.media;
                link.download = fileName;
                link.style.display = 'none';
                document.body.appendChild(link);
                
                setTimeout(() => {
                    link.click();
                    document.body.removeChild(link);
                }, downloadCount * 300); // Stagger downloads
                
                downloadInstructions.push({
                    fileName: fileName,
                    targetPath: targetPath,
                    questionNumber: questionNumber
                });
                
                downloadCount++;
            }
        });
        
        // Show comprehensive instructions after all downloads start
        setTimeout(() => {
            this.showBulkDownloadInstructions(downloadInstructions);
        }, downloadCount * 300 + 1000);
        
        this.showNotification(`Starting download of ${downloadCount} media files...`, 'success', 5000);
    }

    showBulkDownloadInstructions(downloadInstructions) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); display: flex; align-items: center;
            justify-content: center; z-index: 10000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; padding: 30px; border-radius: 10px;
            max-width: 700px; max-height: 80vh; overflow-y: auto;
        `;
        
        content.innerHTML = `
            <h3 style="color: #007bff; margin-bottom: 20px;">
                <i class="fas fa-download"></i> Media Files Downloaded!
            </h3>
            
            <div style="background: #d4edda; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <p><strong>${downloadInstructions.length} files</strong> have been downloaded to your Downloads folder.</p>
                <p>Move them to the quiz assets directory to keep your media organized.</p>
            </div>
            
            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">File Organization Guide:</h4>
                <div style="max-height: 300px; overflow-y: auto;">
                    ${downloadInstructions.map(item => `
                        <div style="padding: 8px; border-bottom: 1px solid #eee; font-family: monospace; font-size: 13px;">
                            <div><strong>Q${item.questionNumber}:</strong> ${item.fileName}</div>
                            <div style="color: #666; margin-left: 20px;">→ Move to: ${item.targetPath}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div style="background: #e8f4ff; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">Quick Steps:</h4>
                <ol style="margin: 10px 0;">
                    <li>Go to your Downloads folder</li>
                    <li>Find the downloaded files (starting with "q1_", "q2_", etc.)</li>
                    <li>Move them to the appropriate folders:
                        <ul style="margin-top: 5px;">
                            <li><strong>Images</strong> → quiz/assets/images/</li>
                            <li><strong>Audio</strong> → quiz/assets/audio/</li>
                            <li><strong>Video</strong> → quiz/assets/video/</li>
                        </ul>
                    </li>
                    <li>Your media will continue to work in the quiz!</li>
                </ol>
            </div>
            
            <div style="text-align: center;">
                <button id="closeBulkInstructionsBtn" class="btn btn-primary">
                    <i class="fas fa-check"></i> Got it!
                </button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        document.getElementById('closeBulkInstructionsBtn').onclick = () => {
            document.body.removeChild(modal);
        };
        
        // Close on background click
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
    }

    getExtensionFromDataURL(dataURL) {
        const mimeType = dataURL.split(';')[0].split(':')[1];
        const mimeToExt = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/gif': 'gif',
            'image/webp': 'webp',
            'audio/mpeg': 'mp3',
            'audio/wav': 'wav',
            'audio/ogg': 'ogg',
            'video/mp4': 'mp4',
            'video/webm': 'webm',
            'video/ogg': 'ogv'
        };
        return mimeToExt[mimeType] || 'bin';
    }

    showMediaHelpGuide() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); display: flex; align-items: center;
            justify-content: center; z-index: 10000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; padding: 30px; border-radius: 10px;
            max-width: 600px; max-height: 80vh; overflow-y: auto;
        `;
        
        content.innerHTML = `
            <h3 style="color: #007bff; margin-bottom: 20px;">
                <i class="fas fa-question-circle"></i> Media Files Help Guide
            </h3>
            
            <div style="background: #e8f4ff; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">How Media Files Work in Quiz:</h4>
                <ol style="margin: 10px 0;">
                    <li><strong>Add Question:</strong> Click "Add Question" and select media type</li>
                    <li><strong>Upload File:</strong> Choose your image, audio, or video file</li>
                    <li><strong>Automatic Download:</strong> File downloads to organize in assets folder</li>
                    <li><strong>Immediate Use:</strong> Media works right away in your quiz!</li>
                    <li><strong>Optional Organization:</strong> Move downloaded files to assets/ for better structure</li>
                </ol>
            </div>
            
            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">Supported File Types:</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px;">
                    <div>
                        <strong>📸 Images:</strong><br>
                        <small>JPG, PNG, GIF, WEBP, SVG, BMP</small>
                    </div>
                    <div>
                        <strong>🎵 Audio:</strong><br>
                        <small>MP3, WAV, OGG, M4A, AAC, FLAC</small>
                    </div>
                    <div>
                        <strong>🎬 Video:</strong><br>
                        <small>MP4, AVI, MOV, WEBM, MKV, WMV</small>
                    </div>
                </div>
            </div>
            
            <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">📁 Recommended Folder Structure:</h4>
                <pre style="margin: 0; font-family: monospace; font-size: 14px; background: white; padding: 10px; border-radius: 3px;">quiz/
├── index.html
├── script.js
├── styles.css
└── assets/
    ├── images/     ← Place image files here
    ├── audio/      ← Place audio files here
    └── video/      ← Place video files here</pre>
            </div>
            
            <div style="background: #d1ecf1; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">💡 Pro Tips:</h4>
                <ul style="margin: 10px 0;">
                    <li>Media works immediately after upload (no waiting!)</li>
                    <li>Use "Organize Media" button to download embedded files</li>
                    <li>Smaller file sizes = faster loading</li>
                    <li>Images auto-open in fullscreen when clicked</li>
                    <li>Audio/video can be stopped to reveal question text</li>
                </ul>
            </div>
            
            <div style="text-align: center;">
                <button id="closeHelpBtn" class="btn btn-primary">
                    <i class="fas fa-check"></i> Got it, thanks!
                </button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        document.getElementById('closeHelpBtn').onclick = () => {
            document.body.removeChild(modal);
        };
        
        // Close on background click
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
    }

    showAssetsBrowser() {
        const selectedMediaType = document.querySelector('input[name="mediaType"]:checked')?.value;
        
        if (!selectedMediaType || selectedMediaType === 'none') {
            this.showNotification('Please select a media type first', 'warning');
            return;
        }

        // Create a modal to show assets browser
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); display: flex; align-items: center;
            justify-content: center; z-index: 10000;
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: white; padding: 30px; border-radius: 10px;
            max-width: 600px; max-height: 80vh; overflow-y: auto;
        `;
        
        content.innerHTML = `
            <h3 style="color: #007bff; margin-bottom: 20px;">
                <i class="fas fa-folder-open"></i> Browse ${selectedMediaType.charAt(0).toUpperCase() + selectedMediaType.slice(1)} Files
            </h3>
            
            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <p><strong>File reference formats for ${selectedMediaType} files:</strong></p>
                <div style="font-family: monospace; color: #666; margin: 10px 0;">
                    <div style="margin: 8px 0;">
                        <strong>Simple filename:</strong><br>
                        <code style="background: #e9ecef; padding: 4px 8px; border-radius: 3px; cursor: pointer;" 
                              onclick="document.getElementById('mediaReference').value='example.${this.getExampleExtension(selectedMediaType)}'; document.body.removeChild(this.closest('.modal-overlay'));">
                            example.${this.getExampleExtension(selectedMediaType)}
                        </code>
                        <small style="color: #666; margin-left: 10px;">(if file is in assets/${selectedMediaType}s/)</small>
                    </div>
                    <div style="margin: 8px 0;">
                        <strong>Full assets path:</strong><br>
                        <code style="background: #e9ecef; padding: 4px 8px; border-radius: 3px; cursor: pointer;"
                              onclick="document.getElementById('mediaReference').value='assets/${selectedMediaType}s/example.${this.getExampleExtension(selectedMediaType)}'; document.body.removeChild(this.closest('.modal-overlay'));">
                            assets/${selectedMediaType}s/example.${this.getExampleExtension(selectedMediaType)}
                        </code>
                    </div>
                    <div style="margin: 8px 0;">
                        <strong>External URL:</strong><br>
                        <code style="background: #e9ecef; padding: 4px 8px; border-radius: 3px; cursor: pointer;"
                              onclick="document.getElementById('mediaReference').value='https://example.com/media.${this.getExampleExtension(selectedMediaType)}'; document.body.removeChild(this.closest('.modal-overlay'));">
                            https://example.com/media.${this.getExampleExtension(selectedMediaType)}
                        </code>
                    </div>
                </div>
            </div>
            
            <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                <h4 style="margin-top: 0;">💡 Pro Tips:</h4>
                <ul style="margin: 10px 0; font-size: 14px;">
                    <li>Place files in <code>assets/${selectedMediaType}s/</code> folder for automatic detection</li>
                    <li>Use simple filenames without spaces or special characters</li>
                    <li>External URLs work for online media files</li>
                    <li>File extensions must match the media type</li>
                </ul>
            </div>
            
            <div style="text-align: center;">
                <button id="closeAssetsBrowserBtn" class="btn btn-primary">
                    <i class="fas fa-check"></i> Got it!
                </button>
            </div>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        // Event listeners
        document.getElementById('closeAssetsBrowserBtn').onclick = () => {
            document.body.removeChild(modal);
        };
        
        // Close on background click
        modal.onclick = (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
            }
        };
    }

    getExampleExtension(mediaType) {
        const extensions = {
            'image': 'jpg',
            'audio': 'mp3',
            'video': 'mp4'
        };
        return extensions[mediaType] || 'file';
    }

    // Function to check current media/question state
    checkMediaState() {
        
        if (this.currentQuestion) {
            const question = this.questions.get(this.currentQuestion);
            
            const questionText = document.getElementById('fullscreenQuestionText');
        }
    }

    // Test function to manually trigger timer for testing
    testTimer(seconds = 10) {
        
        if (!this.timerEnabled) {
            this.timerEnabled = true;
        }
        
        // Temporarily set timer duration for test
        const originalFirstTeamTimer = this.firstTeamTimer;
        this.firstTeamTimer = seconds;
        
        this.startTimer(true);
        
        // Restore original setting after test
        setTimeout(() => {
            this.firstTeamTimer = originalFirstTeamTimer;
        }, 1000);
        
        this.showNotification(`Timer test started for ${seconds} seconds`, 'info');
    }

    // Debug helper function for timer issues
    debugTimer() {
        
        const timerDisplay = document.getElementById('timerDisplay');
        const timerText = document.getElementById('timerText');
        
        if (timerDisplay) {
        }
        
        if (timerText) {
        }
        
        if (this.currentQuestion) {
            const question = this.questions.get(this.currentQuestion);
        }
    }

    // Helper function to clean up old base64 media and suggest file conversion
    convertBase64MediaToFiles() {
        let hasBase64Media = false;
        const questionsToConvert = [];

        this.questions.forEach((question, questionNumber) => {
            if (question.media && question.media.startsWith('data:')) {
                hasBase64Media = true;
                questionsToConvert.push(questionNumber);
            }
        });

        if (hasBase64Media) {
            const convertModal = this.createConversionModal(questionsToConvert);
            document.body.appendChild(convertModal);
        }
    }

    createConversionModal(questionsToConvert) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content">
                <h3>Convert Media Files</h3>
                <p>Found ${questionsToConvert.length} questions with embedded media files.</p>
                <p>For better performance, consider converting these to file references:</p>
                <ul>
                    ${questionsToConvert.map(q => `<li>Question ${q}</li>`).join('')}
                </ul>
                <div class="modal-actions">
                    <button class="btn btn-primary" onclick="this.parentElement.parentElement.parentElement.remove()">
                        OK, I'll convert them later
                    </button>
                    <button class="btn btn-secondary" onclick="quizAdmin.downloadAllMedia(); this.parentElement.parentElement.parentElement.remove()">
                        Download All Media Files
                    </button>
                </div>
            </div>
        `;
        return modal;
    }

    downloadAllMedia() {
        this.questions.forEach((question, questionNumber) => {
            if (question.media && question.media.startsWith('data:')) {
                const link = document.createElement('a');
                link.href = question.media;
                
                // Determine file extension from data URL
                const mimeType = question.media.split(';')[0].split(':')[1];
                let extension = 'bin';
                if (mimeType.includes('image/')) extension = mimeType.split('/')[1];
                if (mimeType.includes('audio/')) extension = mimeType.split('/')[1];
                if (mimeType.includes('video/')) extension = mimeType.split('/')[1];
                
                link.download = `q${questionNumber}_media.${extension}`;
                link.style.display = 'none';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        });
    }

    // Data Import/Export Functions
    showDataManagementModal() {
        document.getElementById('importDataModal').style.display = 'block';
    }

    hideDataManagementModal() {
        document.getElementById('importDataModal').style.display = 'none';
        // Reset form
        document.getElementById('importFile').value = '';
        document.getElementById('importPreview').style.display = 'none';
        document.getElementById('confirmImportBtn').disabled = true;
    }

    selectImportFile() {
        document.getElementById('importFile').click();
    }

    handleImportFileSelection(event) {
        const file = event.target.files[0];
        if (file) {
            document.getElementById('importFileName').textContent = file.name;
            document.getElementById('importPreview').style.display = 'block';
            document.getElementById('confirmImportBtn').disabled = false;
        }
    }

    previewImportData(file) {
        if (!file) {
            document.getElementById('importPreview').style.display = 'none';
            document.getElementById('confirmImportBtn').disabled = true;
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                // Store data for import
                this.pendingImportData = data;
                
                // Show preview
                const preview = document.getElementById('previewContent');
                let previewHtml = '<div style="background: #f8f9fa; padding: 10px; border-radius: 5px;">';
                
                if (data.metadata) {
                    previewHtml += `<p><strong>Export Date:</strong> ${new Date(data.metadata.exportDate).toLocaleDateString()}</p>`;
                    previewHtml += `<p><strong>Data Types:</strong> ${data.metadata.dataTypes ? data.metadata.dataTypes.join(', ') : 'Unknown'}</p>`;
                }
                
                if (data.data) {
                    if (data.data.questions) {
                        previewHtml += `<p><strong>Questions:</strong> ${data.data.questions.length}</p>`;
                    }
                    if (data.data.teams) {
                        previewHtml += `<p><strong>Teams:</strong> ${data.data.teams.length}</p>`;
                    }
                    if (data.data.settings) {
                        previewHtml += `<p><strong>Settings:</strong> Included</p>`;
                    }
                }
                
                previewHtml += '</div>';
                preview.innerHTML = previewHtml;
                
                document.getElementById('importPreview').style.display = 'block';
                document.getElementById('confirmImportBtn').disabled = false;
                
            } catch (error) {
                console.error('Preview error:', error);
                document.getElementById('importPreview').style.display = 'none';
                document.getElementById('confirmImportBtn').disabled = true;
                this.showNotification('Invalid import file: ' + error.message, 'error');
            }
        };
        reader.onerror = () => {
            this.showNotification('Error reading file', 'error');
        };
        reader.readAsText(file);
    }

    async importQuizData() {
        const fileInput = document.getElementById('importFileSelector');
        const file = fileInput.files[0];
        const importMode = document.querySelector('input[name="importMode"]:checked').value;

        if (!file) {
            this.showNotification('Please select a file to import', 'error');
            return;
        }

        try {
            const fileContent = await this.readFileAsText(file);
            const importData = JSON.parse(fileContent);

            // Validate import data structure
            if (!importData.metadata || !importData.data) {
                throw new Error('Invalid import file format');
            }

            // Show confirmation dialog
            const confirmMessage = importMode === 'replace' 
                ? 'This will REPLACE ALL existing data. Are you sure?' 
                : `This will merge the following data types: ${importData.metadata.dataTypes.join(', ')}. Continue?`;
                
            if (!confirm(confirmMessage)) {
                return;
            }

            // Clear existing data if replace mode
            if (importMode === 'replace') {
                this.questions.clear();
                this.teams.clear();
                this.askedQuestions.clear();
                this.correctlyAnsweredQuestions.clear();
                this.rounds.clear();
                this.teamOrder = [];
                this.currentTeamIndex = 0;
                this.currentRound = 1;
            }

            let importedTypes = [];

            // Import questions
            if (importData.data.questions) {
                importData.data.questions.forEach(questionData => {
                    this.questions.set(questionData.number, {
                        text: questionData.text,
                        answer: questionData.answer,
                        firstTeamPoints: questionData.firstTeamPoints,
                        passedTeamPoints: questionData.passedTeamPoints,
                        category: questionData.category,
                        mediaType: questionData.mediaType || 'none',
                        media: questionData.media || null
                    });
                });
                importedTypes.push('questions');
            }

            // Import teams
            if (importData.data.teams) {
                importData.data.teams.forEach(teamData => {
                    if (importMode === 'merge' && this.teams.has(teamData.id)) {
                        // Merge team data
                        const existingTeam = this.teams.get(teamData.id);
                        this.teams.set(teamData.id, {
                            ...existingTeam,
                            ...teamData,
                            score: existingTeam.score + (teamData.score || 0) // Add scores in merge mode
                        });
                    } else {
                        this.teams.set(teamData.id, {
                            name: teamData.name,
                            score: teamData.score || 0,
                            active: teamData.active || false,
                            eliminated: teamData.eliminated || false,
                            eliminationRound: teamData.eliminationRound || null
                        });
                    }
                });
                importedTypes.push('teams');
            }

            // Import game data
            if (importData.data.gameData) {
                const gameData = importData.data.gameData;
                
                if (gameData.askedQuestions) {
                    if (importMode === 'replace') {
                        this.askedQuestions.clear();
                    }
                    gameData.askedQuestions.forEach(q => this.askedQuestions.add(q));
                }
                
                if (gameData.correctlyAnsweredQuestions) {
                    if (importMode === 'replace') {
                        this.correctlyAnsweredQuestions.clear();
                    }
                    gameData.correctlyAnsweredQuestions.forEach(q => this.correctlyAnsweredQuestions.add(q));
                }
                
                if (gameData.teamOrder) {
                    this.teamOrder = [...gameData.teamOrder];
                }
                
                if (gameData.rounds) {
                    if (importMode === 'replace') {
                        this.rounds.clear();
                    }
                    gameData.rounds.forEach(roundData => {
                        this.rounds.set(roundData.roundNumber, {
                            name: roundData.name,
                            teamOrder: roundData.teamOrder || [],
                            timestamp: roundData.timestamp,
                            questionsAsked: roundData.questionsAsked || 0
                        });
                    });
                }
                
                if (gameData.currentTeamIndex !== undefined) {
                    this.currentTeamIndex = gameData.currentTeamIndex;
                }
                
                if (gameData.currentRound !== undefined) {
                    this.currentRound = gameData.currentRound;
                }
                
                importedTypes.push('game data');
            }

            // Import settings
            if (importData.data.settings) {
                const settings = importData.data.settings;
                this.firstTeamTimer = settings.firstTeamTimer || this.firstTeamTimer;
                this.passedTeamTimer = settings.passedTeamTimer || this.passedTeamTimer;
                this.firstTeamPoints = settings.firstTeamPoints || this.firstTeamPoints;
                this.passedTeamPoints = settings.passedTeamPoints || this.passedTeamPoints;
                this.timerEnabled = settings.timerEnabled !== undefined ? settings.timerEnabled : this.timerEnabled;
                this.soundEnabled = settings.soundEnabled !== undefined ? settings.soundEnabled : this.soundEnabled;
                this.eliminationEnabled = settings.eliminationEnabled !== undefined ? settings.eliminationEnabled : this.eliminationEnabled;
                this.eliminationThreshold = settings.eliminationThreshold || this.eliminationThreshold;
                importedTypes.push('settings');
            }

            // Save all data and refresh UI
            this.saveDataToStorage();
            this.generateQuestionGrid();
            this.generateTeamsList();
            this.updateCurrentTeamDisplay();

            this.showNotification(`Data imported successfully! (${importedTypes.join(', ')})`, 'success');
            this.hideDataManagementModal();
            
        } catch (error) {
            console.error('Import error:', error);
            this.showNotification('Error importing data: ' + error.message, 'error');
        }
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }

    // Add export functionality to the existing modal
    exportQuizData() {
        try {
            const exportData = {
                metadata: {
                    exportDate: new Date().toISOString(),
                    version: '1.0',
                    appName: 'Quiz Application',
                    dataTypes: []
                },
                data: {}
            };

            // Check what to export based on checkboxes
            const exportQuestions = document.getElementById('exportQuestions').checked;
            const exportTeams = document.getElementById('exportTeams').checked;
            const exportGameData = document.getElementById('exportGameData').checked;
            const exportSettings = document.getElementById('exportSettings').checked;

            if (exportQuestions) {
                exportData.metadata.dataTypes.push('questions');
                exportData.data.questions = Array.from(this.questions.entries()).map(([number, question]) => ({
                    number,
                    ...question
                }));
            }

            if (exportTeams) {
                exportData.metadata.dataTypes.push('teams');
                exportData.data.teams = Array.from(this.teams.entries()).map(([id, team]) => ({
                    id,
                    ...team
                }));
            }

            if (exportGameData) {
                exportData.metadata.dataTypes.push('gameData');
                exportData.data.gameData = {
                    askedQuestions: Array.from(this.askedQuestions),
                    correctlyAnsweredQuestions: Array.from(this.correctlyAnsweredQuestions),
                    teamOrder: this.teamOrder,
                    rounds: Array.from(this.rounds.entries()).map(([roundNumber, round]) => ({
                        roundNumber,
                        ...round
                    })),
                    currentTeamIndex: this.currentTeamIndex,
                    currentRound: this.currentRound
                };
            }

            if (exportSettings) {
                exportData.metadata.dataTypes.push('settings');
                exportData.data.settings = {
                    firstTeamTimer: this.firstTeamTimer,
                    passedTeamTimer: this.passedTeamTimer,
                    firstTeamPoints: this.firstTeamPoints,
                    passedTeamPoints: this.passedTeamPoints,
                    timerEnabled: this.timerEnabled,
                    soundEnabled: this.soundEnabled,
                    eliminationEnabled: this.eliminationEnabled,
                    eliminationThreshold: this.eliminationThreshold
                };
            }

            // Create and download file
            const dataStr = JSON.stringify(exportData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `quiz_data_${new Date().toISOString().split('T')[0]}.json`;
            link.style.display = 'none';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            URL.revokeObjectURL(link.href);
            
            this.showNotification(`Quiz data exported successfully! (${exportData.metadata.dataTypes.join(', ')})`, 'success');
            this.hideDataManagementModal();
            
        } catch (error) {
            console.error('Export error:', error);
            this.showNotification('Error exporting data: ' + error.message, 'error');
        }
    }

    playSound(soundType) {
        if (!this.soundEnabled) return;

        // Create audio context for sound effects
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        // Different frequencies for different sounds
        const frequencies = {
            'select': 800,
            'correct': 1000,
            'incorrect': 300,
            'reveal': 600,
            'nextTeam': 500,
            'lock': 400,
            'unlock': 700,
            'start': 900,
            'pause': 350,
            'reset': 200,
            'error': 250,
            'delete': 150,
            'victory': 1200
        };

        const frequency = frequencies[soundType] || 500;
        oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem 1.5rem',
            borderRadius: '8px',
            color: 'white',
            fontWeight: '500',
            zIndex: '10000',
            maxWidth: '300px',
            boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
            transform: 'translateX(100%)',
            transition: 'transform 0.3s ease'
        });

        // Set background color based on type
        const colors = {
            'success': '#27ae60',
            'error': '#e74c3c',
            'warning': '#f39c12',
            'info': '#3498db'
        };
        notification.style.background = colors[type] || colors.info;

        document.body.appendChild(notification);

        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Data Persistence Methods
    loadDataFromStorage() {
        try {
            // Load questions
            const savedQuestions = localStorage.getItem('quizQuestions');
            if (savedQuestions) {
                const questionsData = JSON.parse(savedQuestions);
                questionsData.forEach(question => {
                    this.questions.set(question.number, {
                        text: question.text,
                        answer: question.answer,
                        firstTeamPoints: question.firstTeamPoints || question.points || this.firstTeamPoints,
                        passedTeamPoints: question.passedTeamPoints || (question.points ? Math.max(1, Math.floor(question.points / 2)) : this.passedTeamPoints),
                        category: question.category || '',
                        mediaType: question.mediaType || 'none',
                        media: question.media || null
                    });
                });
            }

            // Load teams
            const savedTeams = localStorage.getItem('quizTeams');
            if (savedTeams) {
                const teamsData = JSON.parse(savedTeams);
                this.teams.clear();
                teamsData.forEach(team => {
                    this.teams.set(team.id, {
                        name: team.name,
                        score: team.score || 0,
                        active: team.active || false,
                        eliminated: team.eliminated || false,
                        eliminationRound: team.eliminationRound || null
                    });
                });
            }

            // Load asked questions
            const savedAskedQuestions = localStorage.getItem('quizAskedQuestions');
            if (savedAskedQuestions) {
                const askedQuestionsData = JSON.parse(savedAskedQuestions);
                this.askedQuestions = new Set(askedQuestionsData);
            }

            // Load correctly answered questions
            const savedCorrectlyAnsweredQuestions = localStorage.getItem('quizCorrectlyAnsweredQuestions');
            if (savedCorrectlyAnsweredQuestions) {
                const correctlyAnsweredQuestionsData = JSON.parse(savedCorrectlyAnsweredQuestions);
                this.correctlyAnsweredQuestions = new Set(correctlyAnsweredQuestionsData);
            }

            // Load settings
            const savedSettings = localStorage.getItem('quizSettings');
            if (savedSettings) {
                const settings = JSON.parse(savedSettings);
                this.autoReveal = settings.autoReveal || false;
                this.soundEnabled = settings.soundEnabled !== false; // Default to true
                this.quizStarted = settings.quizStarted || false;
                this.currentTeam = settings.currentTeam || 1;
                this.nextQuestionTeam = settings.nextQuestionTeam || 1;
                this.timerEnabled = settings.timerEnabled || false;
                this.firstTeamTimer = settings.firstTeamTimer || 30;
                this.passedTeamTimer = settings.passedTeamTimer || 20;
                this.firstTeamPoints = settings.firstTeamPoints || 10;
                this.passedTeamPoints = settings.passedTeamPoints || 5;
                this.timerSettingsConfigured = settings.timerSettingsConfigured || false;
                this.pointsSettingsConfigured = settings.pointsSettingsConfigured || false;
                this.currentRound = settings.currentRound || 1;
                
                // Restore audience state if currentTeam was 'audience'
                if (this.currentTeam === 'audience') {
                    this.questionPassedToAudience = true;
                }

                // Update UI settings
                document.getElementById('autoReveal').checked = this.autoReveal;
                document.getElementById('soundEnabled').checked = this.soundEnabled;
            }

            // Load team order
            const savedTeamOrder = localStorage.getItem('quizTeamOrder');
            if (savedTeamOrder) {
                this.teamOrder = JSON.parse(savedTeamOrder);
            }

            // Load rounds data
            const savedRounds = localStorage.getItem('quizRounds');
            if (savedRounds) {
                const roundsData = JSON.parse(savedRounds);
                this.rounds.clear();
                roundsData.forEach(round => {
                    this.rounds.set(round.roundNumber, {
                        name: round.name,
                        teamOrder: round.teamOrder || [],
                        timestamp: round.timestamp,
                        questionsAsked: round.questionsAsked || 0
                    });
                });
            }

        } catch (error) {
            console.error('Error loading data from storage:', error);
            this.showNotification('Error loading saved data. Starting fresh.', 'warning');
        }
        
        // Check for old base64 media files and suggest conversion
        setTimeout(() => {
            this.convertBase64MediaToFiles();
        }, 2000); // Delay to let the UI load first
    }

    saveDataToStorage() {
        try {
            // Save questions
            const questionsData = Array.from(this.questions.entries()).map(([number, question]) => ({
                number,
                ...question
            }));
            localStorage.setItem('quizQuestions', JSON.stringify(questionsData));

            // Save teams
            const teamsData = Array.from(this.teams.entries()).map(([id, team]) => ({
                id,
                ...team
            }));
            localStorage.setItem('quizTeams', JSON.stringify(teamsData));

            // Save asked questions
            localStorage.setItem('quizAskedQuestions', JSON.stringify(Array.from(this.askedQuestions)));

            // Save correctly answered questions
            localStorage.setItem('quizCorrectlyAnsweredQuestions', JSON.stringify(Array.from(this.correctlyAnsweredQuestions)));

            // Save settings
            const settings = {
                autoReveal: this.autoReveal,
                soundEnabled: this.soundEnabled,
                quizStarted: this.quizStarted,
                currentTeam: this.currentTeam,
                nextQuestionTeam: this.nextQuestionTeam,
                timerEnabled: this.timerEnabled,
                firstTeamTimer: this.firstTeamTimer,
                passedTeamTimer: this.passedTeamTimer,
                firstTeamPoints: this.firstTeamPoints,
                passedTeamPoints: this.passedTeamPoints,
                timerSettingsConfigured: this.timerSettingsConfigured,
                pointsSettingsConfigured: this.pointsSettingsConfigured,
                currentRound: this.currentRound
            };
            localStorage.setItem('quizSettings', JSON.stringify(settings));

            // Save team order
            localStorage.setItem('quizTeamOrder', JSON.stringify(this.teamOrder));

            // Save rounds data
            const roundsData = Array.from(this.rounds.entries()).map(([roundNumber, roundData]) => ({
                roundNumber,
                ...roundData
            }));
            localStorage.setItem('quizRounds', JSON.stringify(roundsData));

        } catch (error) {
            console.error('Error saving data to storage:', error);
            this.showNotification('Error saving data to browser storage.', 'error');
        }
    }

    // Bulk Add Methods
    showBulkAddModal() {
        document.getElementById('bulkAddModal').style.display = 'flex';
        document.getElementById('bulkQuestionData').value = '';
    }

    hideBulkAddModal() {
        document.getElementById('bulkAddModal').style.display = 'none';
    }

    saveBulkQuestions() {
        const bulkData = document.getElementById('bulkQuestionData').value.trim();
        if (!bulkData) {
            this.showNotification('Please enter question data', 'error');
            return;
        }

        const lines = bulkData.split('\n');
        let addedCount = 0;
        let errorCount = 0;
        const errors = [];

        lines.forEach((line, index) => {
            const trimmedLine = line.trim();
            if (!trimmedLine) return;

            const parts = trimmedLine.split('|');
            if (parts.length < 3) {
                errorCount++;
                errors.push(`Line ${index + 1}: Invalid format (need at least Question|Answer|Category)`);
                return;
            }

            const questionNumber = parseInt(parts[0].trim());
            const questionText = parts[1].trim();
            const answer = parts[2].trim();
            const category = parts[3] ? parts[3].trim() : '';

            if (isNaN(questionNumber) || questionNumber < 1 || questionNumber > 50) {
                errorCount++;
                errors.push(`Line ${index + 1}: Invalid question number (${parts[0].trim()})`);
                return;
            }

            if (!questionText || !answer) {
                errorCount++;
                errors.push(`Line ${index + 1}: Question text and answer are required`);
                return;
            }

            // Add the question with current point settings
            this.questions.set(questionNumber, {
                text: questionText,
                answer: answer,
                firstTeamPoints: this.firstTeamPoints,
                passedTeamPoints: this.passedTeamPoints,
                category: category,
                mediaType: 'none',
                media: null
            });
            addedCount++;
        });

        if (errors.length > 0) {
            const errorMessage = `Added ${addedCount} questions successfully.\n\nErrors (${errorCount}):\n${errors.join('\n')}`;
            this.showNotification(errorMessage, 'warning');
        } else {
            this.showNotification(`Successfully added ${addedCount} questions!`, 'success');
        }

        this.generateQuestionGrid();
        this.saveDataToStorage(); // Save to localStorage
        this.hideBulkAddModal();
    }

    // Export Data Methods
    exportData() {
        try {
            const exportData = {
                questions: Array.from(this.questions.entries()).map(([number, question]) => ({
                    number,
                    ...question
                })),
                teams: Array.from(this.teams.entries()).map(([id, team]) => ({
                    id,
                    ...team
                })),
                settings: {
                    autoReveal: this.autoReveal,
                    soundEnabled: this.soundEnabled,
                    timerEnabled: this.timerEnabled,
                    firstTeamTimer: this.firstTeamTimer,
                    passedTeamTimer: this.passedTeamTimer,
                    firstTeamPoints: this.firstTeamPoints,
                    passedTeamPoints: this.passedTeamPoints,
                    timerSettingsConfigured: this.timerSettingsConfigured,
                    pointsSettingsConfigured: this.pointsSettingsConfigured
                },
                askedQuestions: Array.from(this.askedQuestions),
                quizStarted: this.quizStarted,
                exportDate: new Date().toISOString(),
                version: '2.0'
            };

            const dataStr = JSON.stringify(exportData, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `quiz-backup-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            this.showNotification('Quiz data exported successfully!', 'success');
        } catch (error) {
            console.error('Export error:', error);
            this.showNotification('Error exporting data: ' + error.message, 'error');
        }
    }

    confirmImportData() {
        if (!this.pendingImportData) {
            this.showNotification('No data to import', 'error');
            return;
        }

        try {
            // Check import mode
            const importMode = document.querySelector('input[name="importMode"]:checked')?.value || 'replace';
            
            // Show confirmation for replace mode
            if (importMode === 'replace') {
                if (!confirm('This will REPLACE ALL existing data. Are you sure?')) {
                    return;
                }
                // Clear existing data for replace mode
                this.questions.clear();
                this.teams.clear();
                this.askedQuestions.clear();
                this.correctlyAnsweredQuestions.clear();
                this.rounds.clear();
            }

            let importedTypes = [];
            const data = this.pendingImportData.data || this.pendingImportData; // Handle both new and old formats

            // Import questions
            if (data.questions) {
                data.questions.forEach(question => {
                    this.questions.set(question.number, {
                        text: question.text,
                        answer: question.answer,
                        firstTeamPoints: question.firstTeamPoints || question.points || this.firstTeamPoints,
                        passedTeamPoints: question.passedTeamPoints || (question.points ? Math.max(1, Math.floor(question.points / 2)) : this.passedTeamPoints),
                        category: question.category || '',
                        mediaType: question.mediaType || 'none',
                        media: question.media || null
                    });
                });
                importedTypes.push('questions');
            }

            // Import teams
            if (data.teams && data.teams.length > 0) {
                data.teams.forEach(team => {
                    if (importMode === 'merge' && this.teams.has(team.id)) {
                        // Merge team data
                        const existingTeam = this.teams.get(team.id);
                        this.teams.set(team.id, {
                            ...existingTeam,
                            ...team,
                            score: existingTeam.score + (team.score || 0) // Add scores in merge mode
                        });
                    } else {
                        this.teams.set(team.id, {
                            name: team.name,
                            score: team.score || 0,
                            active: team.active || false,
                            eliminated: team.eliminated || false,
                            eliminationRound: team.eliminationRound || null
                        });
                    }
                });
                importedTypes.push('teams');
            } else if (importMode === 'replace') {
                // Fallback to default teams only in replace mode
                this.initializeDefaultTeams();
            }

            // Import game data
            if (data.gameData) {
                const gameData = data.gameData;
                if (gameData.askedQuestions) {
                    if (importMode === 'replace') {
                        this.askedQuestions.clear();
                    }
                    gameData.askedQuestions.forEach(q => this.askedQuestions.add(q));
                    importedTypes.push('game progress');
                }

                if (gameData.correctlyAnsweredQuestions) {
                    if (importMode === 'replace') {
                        this.correctlyAnsweredQuestions.clear();
                    }
                    gameData.correctlyAnsweredQuestions.forEach(q => this.correctlyAnsweredQuestions.add(q));
                }
            }

            // Import settings
            if (data.settings) {
                this.autoReveal = data.settings.autoReveal || false;
                this.soundEnabled = data.settings.soundEnabled !== false;
                this.timerEnabled = data.settings.timerEnabled || false;
                this.firstTeamTimer = data.settings.firstTeamTimer || 30;
                this.passedTeamTimer = data.settings.passedTeamTimer || 20;
                this.firstTeamPoints = data.settings.firstTeamPoints || 10;
                this.passedTeamPoints = data.settings.passedTeamPoints || 5;
                this.timerSettingsConfigured = data.settings.timerSettingsConfigured || false;
                this.pointsSettingsConfigured = data.settings.pointsSettingsConfigured || false;
                
                document.getElementById('autoReveal').checked = this.autoReveal;
                document.getElementById('soundEnabled').checked = this.soundEnabled;
                importedTypes.push('settings');
            }

            // Update quiz state
            this.quizStarted = false;
            this.currentQuestion = null;
            this.currentTeam = 1;

            // Update UI
            this.generateQuestionGrid();
            this.updateTeamsDisplay();
            this.updateScoreboard();

            // Save imported data to localStorage
            this.saveDataToStorage();

            this.hideDataManagementModal();
            this.showNotification(`Quiz data imported successfully! (${importedTypes.join(', ')})`, 'success');

        } catch (error) {
            console.error('Import error:', error);
            this.showNotification('Error importing data: ' + error.message, 'error');
        }
    }

    // Clear All Data Methods
    showClearAllModal() {
        document.getElementById('clearAllModal').style.display = 'flex';
        document.getElementById('clearConfirmation').value = '';
        document.getElementById('confirmClearBtn').disabled = true;
    }

    hideClearAllModal() {
        document.getElementById('clearAllModal').style.display = 'none';
    }

    validateClearConfirmation(value) {
        const isValid = value === 'DELETE ALL';
        document.getElementById('confirmClearBtn').disabled = !isValid;
        
        const input = document.getElementById('clearConfirmation');
        if (isValid) {
            input.style.borderColor = '#28a745';
            input.style.backgroundColor = '#d4edda';
        } else {
            input.style.borderColor = '#dc3545';
            input.style.backgroundColor = value ? '#f8d7da' : '#fff';
        }
    }

    confirmClearAll() {
        const confirmation = document.getElementById('clearConfirmation').value;
        if (confirmation !== 'DELETE ALL') {
            this.showNotification('Please type "DELETE ALL" to confirm', 'error');
            return;
        }

        // Clear all data
        this.questions.clear();
        this.teams.clear();
        this.askedQuestions.clear();
        this.correctlyAnsweredQuestions.clear();
        
        // Reset round and team management data
        this.currentRound = 1;
        this.rounds.clear();
        this.teamOrder = [];
        this.originalTeamPositions.clear();
        
        // Reset state
        this.currentQuestion = null;
        this.currentTeam = 1;
        this.nextQuestionTeam = 1;
        this.quizStarted = false;
        this.autoReveal = false;
        this.soundEnabled = true;
        this.currentQuestionTriedTeams = new Set();
        this.questionStartingTeam = null;
        this.questionPassedToAudience = false;

        // Reset settings
        document.getElementById('autoReveal').checked = false;
        document.getElementById('soundEnabled').checked = true;

        // Initialize default teams
        this.initializeDefaultTeams();

        // Clear localStorage
        localStorage.removeItem('quizQuestions');
        localStorage.removeItem('quizTeams');
        localStorage.removeItem('quizAskedQuestions');
        localStorage.removeItem('quizSettings');
        localStorage.removeItem('quizRounds');
        localStorage.removeItem('quizTeamOrder');

        // Update UI
        this.generateQuestionGrid();
        this.updateTeamsDisplay();
        this.updateScoreboard();
        this.updateDashboard();
        this.updateRoundDisplay();
        this.closeQuestion();

        this.hideClearAllModal();
        this.showNotification('All data cleared successfully! Quiz reset to initial state.', 'success');
    }

    // Charts and Analytics Methods
    showChartsModal() {
        document.getElementById('chartsModal').style.display = 'flex';
        this.initializeCharts();
        
        // Add event listeners
        document.getElementById('closeChartsModal').onclick = () => this.hideChartsModal();
        document.getElementById('closeChartsBtn').onclick = () => this.hideChartsModal();
        
        // Chart tab navigation
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.onclick = (e) => this.switchChart(e.target.dataset.chart);
        });
    }

    hideChartsModal() {
        document.getElementById('chartsModal').style.display = 'none';
    }

    switchChart(chartType) {
        // Update tabs
        document.querySelectorAll('.chart-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-chart="${chartType}"]`).classList.add('active');
        
        // Update content
        document.querySelectorAll('.chart-section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(`${chartType}Chart`).classList.add('active');
        
        // Initialize specific chart
        switch(chartType) {
            case 'overview':
                this.generateOverviewChart();
                break;
            case 'rounds':
                this.generateRoundsChart();
                break;
            case 'performance':
                this.generatePerformanceChart();
                break;
            case 'elimination':
                this.generateEliminationChart();
                break;
        }
    }

    initializeCharts() {
        this.generateOverviewChart();
    }

    generateOverviewChart() {
        const container = document.getElementById('standingsChart');
        container.innerHTML = '';
        
        if (this.teams.size === 0) {
            container.innerHTML = '<p class="no-data">No teams data available</p>';
            return;
        }
        
        // Sort teams by score
        const sortedTeams = Array.from(this.teams.entries())
            .sort(([,a], [,b]) => b.score - a.score);
        
        const maxScore = Math.max(...sortedTeams.map(([,team]) => team.score), 1);
        
        sortedTeams.forEach(([teamId, team], index) => {
            const standing = document.createElement('div');
            standing.className = `standing-item rank-${Math.min(index + 1, 3)}`;
            if (team.eliminated) standing.classList.add('eliminated');
            
            const scorePercentage = (team.score / maxScore) * 100;
            standing.style.setProperty('--score-width', `${scorePercentage}%`);
            
            const questionsAnswered = this.getTeamQuestionsAnswered(teamId);
            const winRate = questionsAnswered > 0 ? ((team.score / 10) / questionsAnswered * 100).toFixed(1) : 0;
            
            standing.innerHTML = `
                <div class="rank-badge rank-${Math.min(index + 1, 3)}">${index + 1}</div>
                <div class="team-details">
                    <div class="team-name-chart">${team.name}</div>
                    <div class="team-stats">
                        <div class="stat-value">
                            <i class="fas fa-question-circle"></i>
                            <span>${questionsAnswered} answered</span>
                        </div>
                        <div class="stat-value">
                            <i class="fas fa-percentage"></i>
                            <span>${winRate}% success</span>
                        </div>
                        ${team.eliminated ? `<div class="stat-value"><i class="fas fa-times-circle"></i><span>Eliminated R${team.eliminationRound}</span></div>` : ''}
                    </div>
                </div>
                <div class="score-display">${team.score}</div>
            `;
            
            container.appendChild(standing);
        });
        
        this.generateSummaryStats();
    }

    generateSummaryStats() {
        const container = document.getElementById('summaryStats');
        container.innerHTML = '';
        
        const totalTeams = this.teams.size;
        const activeTeams = Array.from(this.teams.values()).filter(team => !team.eliminated).length;
        const eliminatedTeams = totalTeams - activeTeams;
        const totalQuestions = this.askedQuestions.size;
        const averageScore = totalTeams > 0 ? 
            Array.from(this.teams.values()).reduce((sum, team) => sum + team.score, 0) / totalTeams : 0;
        
        const stats = [
            { label: 'Total Teams', value: totalTeams, icon: 'fas fa-users' },
            { label: 'Active Teams', value: activeTeams, icon: 'fas fa-user-check' },
            { label: 'Eliminated', value: eliminatedTeams, icon: 'fas fa-user-times' },
            { label: 'Questions Asked', value: totalQuestions, icon: 'fas fa-question-circle' },
            { label: 'Average Score', value: averageScore.toFixed(1), icon: 'fas fa-chart-bar' },
            { label: 'Current Round', value: this.currentRound, icon: 'fas fa-flag' }
        ];
        
        stats.forEach(stat => {
            const card = document.createElement('div');
            card.className = 'summary-card';
            card.innerHTML = `
                <div class="summary-value">${stat.value}</div>
                <div class="summary-label">
                    <i class="${stat.icon}"></i> ${stat.label}
                </div>
            `;
            container.appendChild(card);
        });
    }

    generateRoundsChart() {
        const canvas = document.getElementById('roundProgressCanvas');
        const ctx = canvas.getContext('2d');
        const legend = document.getElementById('roundsLegend');
        
        // Clear previous content
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        legend.innerHTML = '';
        
        if (this.rounds.size === 0) {
            ctx.font = '20px Arial';
            ctx.fillStyle = '#6c757d';
            ctx.textAlign = 'center';
            ctx.fillText('No round data available', canvas.width/2, canvas.height/2);
            return;
        }
        
        const teams = Array.from(this.teams.entries());
        const rounds = Array.from(this.rounds.entries()).sort(([a], [b]) => a - b);
        
        // Setup chart dimensions
        const padding = 60;
        const chartWidth = canvas.width - (padding * 2);
        const chartHeight = canvas.height - (padding * 2);
        const maxScore = Math.max(...teams.map(([,team]) => team.score), 1);
        
        // Draw axes
        ctx.strokeStyle = '#dee2e6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, padding + chartHeight);
        ctx.lineTo(padding + chartWidth, padding + chartHeight);
        ctx.stroke();
        
        // Generate colors for teams
        const colors = this.generateTeamColors(teams.length);
        
        // Calculate bar dimensions
        const barGroupWidth = chartWidth / rounds.length;
        const barWidth = barGroupWidth / teams.length * 0.8; // 80% of available space for bars
        const barSpacing = barGroupWidth * 0.1; // 10% spacing between groups
        
        // Draw bars for each round
        rounds.forEach(([roundNum, roundData], roundIndex) => {
            const groupX = padding + roundIndex * barGroupWidth;
            
            teams.forEach(([teamId, team], teamIndex) => {
                const color = colors[teamIndex];
                
                // Calculate team score progression for this round
                const teamScore = team.score * ((roundIndex + 1) / rounds.length);
                const barHeight = (teamScore / maxScore) * chartHeight;
                
                const barX = groupX + barSpacing + teamIndex * barWidth;
                const barY = padding + chartHeight - barHeight;
                
                // Draw bar
                ctx.fillStyle = color;
                ctx.fillRect(barX, barY, barWidth, barHeight);
                
                // Add border to bars
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1;
                ctx.strokeRect(barX, barY, barWidth, barHeight);
                
                // Add value labels on top of bars
                if (barHeight > 20) {
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '10px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText(Math.round(teamScore), barX + barWidth/2, barY + 15);
                }
            });
        });
        
        // Add to legend
        teams.forEach(([teamId, team], teamIndex) => {
            const color = colors[teamIndex];
            const legendItem = document.createElement('div');
            legendItem.className = 'legend-item';
            legendItem.innerHTML = `
                <div class="legend-color" style="background-color: ${color}"></div>
                <span>${team.name} (${team.score} pts)</span>
            `;
            legend.appendChild(legendItem);
        });
        
        // Draw round labels
        ctx.fillStyle = '#6c757d';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        
        rounds.forEach(([roundNum, roundData], index) => {
            const x = padding + index * barGroupWidth + barGroupWidth/2;
            ctx.fillText(`R${roundNum}`, x, canvas.height - 20);
        });
        
        // Draw score axis labels
        ctx.textAlign = 'right';
        const scoreSteps = 5;
        for (let i = 0; i <= scoreSteps; i++) {
            const score = (maxScore / scoreSteps) * i;
            const y = padding + chartHeight - (i / scoreSteps) * chartHeight;
            ctx.fillText(Math.round(score), padding - 10, y + 4);
        }
    }

    generatePerformanceChart() {
        const canvas = document.getElementById('performanceCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const teams = Array.from(this.teams.entries());
        
        if (teams.length === 0) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#666';
            ctx.font = '16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('No team data available', canvas.width / 2, canvas.height / 2);
            return;
        }

        // Chart dimensions
        const padding = 60;
        const chartWidth = canvas.width - (padding * 2);
        const chartHeight = canvas.height - (padding * 2);
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Get team data
        const teamData = teams.map(([id, team]) => ({
            id,
            name: team.name,
            score: team.score,
            winRate: this.calculateWinRate(id),
            avgPointsPerRound: this.currentRound > 1 ? team.score / (this.currentRound - 1) : 0
        }));

        // Sort by score for better visualization
        teamData.sort((a, b) => b.score - a.score);

        // Calculate bar dimensions
        const barWidth = chartWidth / (teamData.length * 2); // Space for bars and gaps
        const maxScore = Math.max(...teamData.map(t => t.score), 10);
        const scoreScale = chartHeight / maxScore;

        // Generate team colors
        const teamColors = teamData.map((_, index) => 
            `hsl(${(index * 360 / teamData.length)}, 70%, 60%)`
        );

        // Draw bars
        teamData.forEach((team, index) => {
            const x = padding + (index * barWidth * 2) + barWidth * 0.5;
            const barHeight = team.score * scoreScale;
            const y = padding + chartHeight - barHeight;

            // Draw bar
            ctx.fillStyle = teamColors[index];
            ctx.fillRect(x, y, barWidth, barHeight);

            // Draw bar outline
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, barWidth, barHeight);

            // Draw score label on top of bar
            ctx.fillStyle = '#333';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(team.score.toString(), x + barWidth / 2, y - 5);

            // Draw team name at bottom
            ctx.save();
            ctx.translate(x + barWidth / 2, padding + chartHeight + 15);
            ctx.font = '11px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(team.name, 0, 0);
            ctx.restore();

            // Draw additional metrics below team name
            ctx.font = '9px Arial';
            ctx.fillStyle = '#666';
            ctx.fillText(`WR: ${team.winRate.toFixed(0)}%`, x + barWidth / 2, padding + chartHeight + 30);
            ctx.fillText(`Avg: ${team.avgPointsPerRound.toFixed(1)}`, x + barWidth / 2, padding + chartHeight + 42);
        });

        // Draw Y-axis
        ctx.strokeStyle = '#666';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, padding + chartHeight);
        ctx.stroke();

        // Draw X-axis
        ctx.beginPath();
        ctx.moveTo(padding, padding + chartHeight);
        ctx.lineTo(padding + chartWidth, padding + chartHeight);
        ctx.stroke();

        // Draw Y-axis labels (scores)
        ctx.fillStyle = '#666';
        ctx.font = '10px Arial';
        ctx.textAlign = 'right';
        const scoreSteps = 5;
        for (let i = 0; i <= scoreSteps; i++) {
            const score = (maxScore / scoreSteps) * i;
            const y = padding + chartHeight - (score * scoreScale);
            ctx.fillText(score.toFixed(0), padding - 10, y + 3);
            
            // Draw grid lines
            if (i > 0) {
                ctx.strokeStyle = '#eee';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(padding, y);
                ctx.lineTo(padding + chartWidth, y);
                ctx.stroke();
            }
        }

        // Chart title
        ctx.fillStyle = '#333';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Team Performance Overview', canvas.width / 2, 25);

        // Legend
        ctx.font = '10px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('Score (bars) | WR: Win Rate | Avg: Avg Points/Round', padding, canvas.height - 10);

        // Also generate the existing cards
        this.generateWinRateCard();
        this.generatePointsPerRoundCard();
        this.generateConsistencyCard();
        this.generateStreaksCard();
    }

    generateWinRateCard() {
        const container = document.getElementById('winRateCard');
        const teams = Array.from(this.teams.entries());
        
        if (teams.length === 0) {
            container.innerHTML = '<h4>Win Rate</h4><p>No data available</p>';
            return;
        }
        
        const bestTeam = teams.reduce((best, [id, team]) => {
            const winRate = this.calculateWinRate(id);
            const bestRate = this.calculateWinRate(best[0]);
            return winRate > bestRate ? [id, team] : best;
        });
        
        const winRate = this.calculateWinRate(bestTeam[0]);
        
        container.innerHTML = `
            <h4><i class="fas fa-trophy"></i> Highest Win Rate</h4>
            <div class="metric-value">${winRate.toFixed(1)}%</div>
            <div class="metric-description">${bestTeam[1].name}</div>
        `;
    }

    generatePointsPerRoundCard() {
        const container = document.getElementById('pointsPerRoundCard');
        const avgPointsPerRound = this.currentRound > 1 ? 
            Array.from(this.teams.values()).reduce((sum, team) => sum + team.score, 0) / this.teams.size / (this.currentRound - 1) : 0;
        
        container.innerHTML = `
            <h4><i class="fas fa-chart-line"></i> Avg Points/Round</h4>
            <div class="metric-value">${avgPointsPerRound.toFixed(1)}</div>
            <div class="metric-description">Across all teams</div>
        `;
    }

    generateConsistencyCard() {
        const container = document.getElementById('consistencyCard');
        const scores = Array.from(this.teams.values()).map(team => team.score);
        const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
        const variance = scores.reduce((sum, score) => sum + Math.pow(score - avg, 2), 0) / scores.length;
        const stdDev = Math.sqrt(variance);
        const consistency = avg > 0 ? (1 - (stdDev / avg)) * 100 : 100;
        
        container.innerHTML = `
            <h4><i class="fas fa-balance-scale"></i> Score Consistency</h4>
            <div class="metric-value">${Math.max(0, consistency).toFixed(1)}%</div>
            <div class="metric-description">Lower = more spread out</div>
        `;
    }

    generateStreaksCard() {
        const container = document.getElementById('streaksCard');
        const teams = Array.from(this.teams.entries()).sort(([,a], [,b]) => b.score - a.score);
        const leader = teams[0];
        const runnerUp = teams[1];
        const lead = leader && runnerUp ? leader[1].score - runnerUp[1].score : 0;
        
        container.innerHTML = `
            <h4><i class="fas fa-fire"></i> Current Lead</h4>
            <div class="metric-value">${lead}</div>
            <div class="metric-description">${leader ? leader[1].name + ' ahead' : 'No leader'}</div>
        `;
    }

    generateEliminationChart() {
        this.generateEliminationTimeline();
        this.generateSurvivalChart();
    }

    generateEliminationTimeline() {
        const container = document.getElementById('eliminationTimeline');
        container.innerHTML = '';
        
        const rounds = Array.from(this.rounds.entries()).sort(([a], [b]) => a - b);
        
        if (rounds.length === 0) {
            container.innerHTML = '<p class="no-data">No elimination data available</p>';
            return;
        }
        
        rounds.forEach(([roundNum, roundData]) => {
            const eliminatedInRound = Array.from(this.teams.entries())
                .filter(([,team]) => team.eliminationRound === roundNum);
            
            const roundDiv = document.createElement('div');
            roundDiv.className = 'timeline-round';
            
            roundDiv.innerHTML = `
                <div class="round-header">
                    <div class="round-circle">R${roundNum}</div>
                    <div class="round-info">
                        <div class="round-title">${roundData.name}</div>
                        <div class="round-details">
                            ${roundData.questionsAsked} questions asked • 
                            ${eliminatedInRound.length} team(s) eliminated
                        </div>
                    </div>
                </div>
                <div class="eliminated-teams">
                    ${eliminatedInRound.map(([,team]) => 
                        `<div class="eliminated-tag">
                            <i class="fas fa-times"></i> ${team.name}
                        </div>`
                    ).join('')}
                </div>
            `;
            
            container.appendChild(roundDiv);
        });
    }

    generateSurvivalChart() {
        const container = document.getElementById('survivalChart');
        container.innerHTML = '<h4>Team Survival by Round</h4>';
        
        const rounds = Array.from(this.rounds.entries()).sort(([a], [b]) => a - b);
        
        if (rounds.length === 0) {
            container.innerHTML += '<p class="no-data">No survival data available</p>';
            return;
        }
        
        const barsContainer = document.createElement('div');
        barsContainer.className = 'survival-bars';
        
        const labelsContainer = document.createElement('div');
        labelsContainer.className = 'survival-labels';
        
        rounds.forEach(([roundNum, roundData]) => {
            const teamsAlive = Array.from(this.teams.values())
                .filter(team => !team.eliminated || team.eliminationRound > roundNum).length;
            
            const percentage = (teamsAlive / this.teams.size) * 100;
            
            const bar = document.createElement('div');
            bar.className = 'survival-bar';
            bar.style.height = `${percentage}%`;
            bar.textContent = teamsAlive;
            bar.title = `Round ${roundNum}: ${teamsAlive} teams surviving`;
            
            const label = document.createElement('div');
            label.className = 'survival-label';
            label.textContent = `R${roundNum}`;
            
            barsContainer.appendChild(bar);
            labelsContainer.appendChild(label);
        });
        
        container.appendChild(barsContainer);
        container.appendChild(labelsContainer);
    }

    // Helper methods for charts
    getTeamQuestionsAnswered(teamId) {
        const team = this.teams.get(teamId);
        const avgPoints = (this.firstTeamPoints + this.passedTeamPoints) / 2;
        return Math.max(1, Math.round(team.score / avgPoints));
    }

    calculateWinRate(teamId) {
        const questionsAnswered = this.getTeamQuestionsAnswered(teamId);
        const team = this.teams.get(teamId);
        const avgPoints = (this.firstTeamPoints + this.passedTeamPoints) / 2;
        return questionsAnswered > 0 ? (team.score / (questionsAnswered * avgPoints)) * 100 : 0;
    }

    generateTeamColors(count) {
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
            '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
        ];
        
        const result = [];
        for (let i = 0; i < count; i++) {
            result.push(colors[i % colors.length]);
        }
        return result;
    }

    exportChartData() {
        const data = {
            teams: Array.from(this.teams.entries()).map(([id, team]) => ({
                id,
                name: team.name,
                score: team.score,
                eliminated: team.eliminated,
                eliminationRound: team.eliminationRound
            })),
            rounds: Array.from(this.rounds.entries()).map(([num, round]) => ({
                number: num,
                name: round.name,
                questionsAsked: round.questionsAsked,
                timestamp: round.timestamp
            })),
            summary: {
                totalQuestions: this.askedQuestions.size,
                currentRound: this.currentRound,
                exportDate: new Date().toISOString()
            }
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `quiz-analytics-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.showNotification('Chart data exported successfully!', 'success');
    }

    // End Quiz functionality
    showEndQuizModal() {
        // Check if quiz has been started
        if (!this.quizStarted) {
            this.showNotification('Cannot end quiz: Quiz has not been started yet!', 'error');
            return;
        }

        // Check if any questions have been asked
        if (this.askedQuestions.size === 0) {
            this.showNotification('Cannot end quiz: No questions have been asked yet!', 'error');
            return;
        }

        // Check if there are any teams
        if (this.teams.size === 0) {
            this.showNotification('Cannot end quiz: No teams have been added yet!', 'error');
            return;
        }

        // Show confirmation dialog first
        const confirmed = confirm('Are you sure you want to end the quiz and show final results?');
        if (!confirmed) return;
        
        this.calculateWinners();
        this.showWinnersModal();
    }
    
    calculateWinners() {
        // Get all teams with their final scores
        const teamsArray = Array.from(this.teams.entries()).map(([id, team]) => ({
            id: id,
            name: team.name,
            score: team.score,
            eliminated: team.eliminated || false
        }));
        
        // Sort by score (highest first)
        teamsArray.sort((a, b) => b.score - a.score);
        
        this.finalRankings = teamsArray;
        return teamsArray;
    }
    
    showWinnersModal() {
        const overlay = document.getElementById('winnersOverlay');
        const rankings = this.finalRankings || this.calculateWinners();
        
        // Populate podium positions
        if (rankings.length >= 1) {
            document.getElementById('firstPlaceTeam').textContent = rankings[0].name;
            document.getElementById('firstPlaceScore').textContent = `${rankings[0].score} pts`;
        }
        
        if (rankings.length >= 2) {
            document.getElementById('secondPlaceTeam').textContent = rankings[1].name;
            document.getElementById('secondPlaceScore').textContent = `${rankings[1].score} pts`;
        } else {
            document.getElementById('secondPlaceTeam').textContent = 'No Team';
            document.getElementById('secondPlaceScore').textContent = '0 pts';
        }
        
        if (rankings.length >= 3) {
            document.getElementById('thirdPlaceTeam').textContent = rankings[2].name;
            document.getElementById('thirdPlaceScore').textContent = `${rankings[2].score} pts`;
        } else {
            document.getElementById('thirdPlaceTeam').textContent = 'No Team';
            document.getElementById('thirdPlaceScore').textContent = '0 pts';
        }
        
        // Populate final statistics
        this.populateFinalStats();
        
        // Show the modal
        overlay.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Play victory sound
        this.playSound('victory');
    }
    
    populateFinalStats() {
        const statsContainer = document.getElementById('finalStats');
        const rankings = this.finalRankings || [];
        
        const totalQuestions = this.questions.size;
        const questionsAsked = this.askedQuestions.size;
        const totalRounds = this.currentRound;
        const totalTeams = this.teams.size;
        
        const stats = [
            { label: 'Total Questions', value: totalQuestions },
            { label: 'Questions Asked', value: questionsAsked },
            { label: 'Total Rounds', value: totalRounds },
            { label: 'Teams Participated', value: totalTeams },
            { label: 'Highest Score', value: rankings[0]?.score || 0 },
            { label: 'Average Score', value: rankings.length > 0 ? Math.round(rankings.reduce((sum, team) => sum + team.score, 0) / rankings.length) : 0 }
        ];
        
        statsContainer.innerHTML = stats.map(stat => `
            <div class="stat-item">
                <div class="stat-value">${stat.value}</div>
                <div class="stat-label">${stat.label}</div>
            </div>
        `).join('');
    }
    
    closeWinnersModal() {
        const overlay = document.getElementById('winnersOverlay');
        overlay.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
    
    exportFinalResults() {
        const rankings = this.finalRankings || this.calculateWinners();
        const timestamp = new Date().toISOString().split('T')[0];
        
        const results = {
            quizTitle: `Quiz Results - ${timestamp}`,
            date: new Date().toISOString(),
            totalRounds: this.currentRound,
            questionsAsked: this.askedQuestions.size,
            totalQuestions: this.questions.size,
            finalRankings: rankings.map((team, index) => ({
                position: index + 1,
                teamName: team.name,
                finalScore: team.score,
                status: team.eliminated ? 'Eliminated' : 'Active'
            })),
            roundDetails: Array.from(this.rounds.entries()).map(([roundNum, round]) => ({
                round: roundNum,
                name: round.name,
                questionsInRound: round.questionsAsked || 0
            }))
        };
        
        const dataStr = JSON.stringify(results, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `quiz-final-results-${timestamp}.json`;
        link.click();
        URL.revokeObjectURL(url);
        
        this.showNotification('Final results exported successfully!', 'success');
    }
    
    startNewQuiz() {
        const confirmed = confirm('This will clear all current data and start a fresh quiz. Are you sure?');
        if (!confirmed) return;
        
        // Reset all quiz data
        this.questions.clear();
        this.teams.clear();
        this.askedQuestions.clear();
        this.rounds.clear();
        this.currentRound = 1;
        this.currentTeamIndex = 0;
        this.finalRankings = null;
        
        // Close the modal
        this.closeWinnersModal();
        
        // Update displays
        this.updateQuestionGrid();
        this.updateRoundDisplay();
        this.updateDashboard();
        this.updateNextTeamDisplay();
        
        // Save to localStorage
        this.saveToLocalStorage();
        
        this.showNotification('New quiz started! Add questions and teams to begin.', 'success');
    }
}

// Initialize the quiz admin when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.quizAdmin = new QuizAdmin();
    
    // Initialize round display
    window.quizAdmin.updateRoundDisplay();
    
    // Initialize dashboard
    window.quizAdmin.updateDashboard();
    
    // Initialize next team display
    window.quizAdmin.updateNextTeamDisplay();
    
    // Add sample questions only if no questions exist (first time use)
    setTimeout(() => {
        if (window.quizAdmin && window.quizAdmin.questions.size === 0) {
            // Sample questions - only added on first use
            const sampleQuestions = [
                {
                    number: 1,
                    text: "What is the capital of France?",
                    answer: "Paris",
                    points: 10,
                    category: "Geography"
                },
                {
                    number: 2,
                    text: "Who painted the Mona Lisa?",
                    answer: "Leonardo da Vinci",
                    points: 15,
                    category: "Art"
                },
                {
                    number: 3,
                    text: "What is the largest planet in our solar system?",
                    answer: "Jupiter",
                    points: 10,
                    category: "Science"
                },
                {
                    number: 4,
                    text: "In which year did World War II end?",
                    answer: "1945",
                    points: 20,
                    category: "History"
                },
                {
                    number: 5,
                    text: "What is the chemical symbol for gold?",
                    answer: "Au",
                    points: 10,
                    category: "Science"
                }
            ];

            sampleQuestions.forEach(q => {
                window.quizAdmin.questions.set(q.number, {
                    text: q.text,
                    answer: q.answer,
                    points: q.points,
                    category: q.category,
                    mediaType: 'none',
                    media: null
                });
            });
            
            // Save the sample questions and regenerate grid
            window.quizAdmin.saveDataToStorage();
            window.quizAdmin.generateQuestionGrid();
            window.quizAdmin.showNotification('Welcome! Sample questions have been added to get you started.', 'info');
        }
    }, 500);
});
