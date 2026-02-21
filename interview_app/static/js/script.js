document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const transcriptBox = document.getElementById('transcript-box');
    const micBtn = document.getElementById('mic-btn');
    const finishBtn = document.getElementById('finish-btn');
    const aiSpeakingIndicator = document.getElementById('ai-speaking-indicator');

    // --- State ---
    let isListening = false;
    let transcript = [];
    let speechRecognition;
    let synthVoices = [];
    window._transcript = transcript;
    window._transcriptCount = 0;

    const interviewState = {
        role: 'Software Engineer',
        experience: 'Mid-Level',
        tech_stack: 'General',
        skills: [],
        interviewer: {
            name: 'Sarah',
            title: 'Sr. Engineering Manager',
            gender: 'female'
        },
        currentStage: 0,
        stages: ['Introduction', 'Technical Assessment', 'System Design', 'Behavioral', 'Closing']
    };

    // --- Load session context ---
    function init() {
        const saved = localStorage.getItem('currentInterview');
        if (saved) {
            const d = JSON.parse(saved);
            interviewState.role = d.role || 'Software Engineer';
            interviewState.experience = d.experience || 'Mid-Level';
            interviewState.tech_stack = d.tech_stack || 'General';
            interviewState.skills = d.skills || [];
        }

        // Update interviewer name in UI
        const nameEl = document.getElementById('interviewer-name');
        const titleEl = document.getElementById('interviewer-title');
        if (nameEl) nameEl.textContent = interviewState.interviewer.name;
        if (titleEl) titleEl.textContent = interviewState.interviewer.title + ' · AI Interviewer';

        loadVoices();
        setupSpeechRecognition();

        // Give camera a moment to init, then start
        setTimeout(startInterview, 1800);
    }

    // --- Voice loading ---
    function loadVoices() {
        synthVoices = window.speechSynthesis.getVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = () => {
                synthVoices = window.speechSynthesis.getVoices();
            };
        }
    }

    // --- Speech Recognition ---
    function setupSpeechRecognition() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
            console.warn('Speech Recognition not supported in this browser.');
            if (micBtn) {
                micBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> <span>Not Supported</span>';
                micBtn.disabled = true;
                micBtn.classList.add('opacity-50');
            }
            return;
        }
        speechRecognition = new SR();
        speechRecognition.continuous = false;
        speechRecognition.interimResults = true;
        speechRecognition.lang = 'en-US';

        speechRecognition.onstart = () => {
            isListening = true;
            setMicState(true);
        };

        speechRecognition.onend = () => {
            isListening = false;
            setMicState(false);
        };

        speechRecognition.onerror = (event) => {
            isListening = false;
            setMicState(false);
            if (event.error !== 'no-speech') {
                addToTranscript('system', 'Mic error: ' + event.error + '. Please try again.');
            }
        };

        // Show live partial transcript while speaking
        let partialEl = null;
        speechRecognition.onresult = (event) => {
            const results = Array.from(event.results);
            const text = results.map(r => r[0].transcript).join('');
            const isFinal = results[results.length - 1].isFinal;

            if (!isFinal) {
                // Show partial
                if (!partialEl) {
                    partialEl = document.createElement('div');
                    partialEl.className = 'text-xs text-gray-500 italic px-2';
                    transcriptBox.appendChild(partialEl);
                }
                partialEl.textContent = '🎤 ' + text + '...';
                transcriptBox.scrollTop = transcriptBox.scrollHeight;
            } else {
                if (partialEl) { partialEl.remove(); partialEl = null; }
                if (text.trim()) processUserResponse(text.trim());
            }
        };
    }

    function setMicState(active) {
        if (!micBtn) return;
        if (active) {
            micBtn.className = 'listening-pulse bg-red-600 text-white px-7 py-2.5 rounded-full font-bold flex items-center gap-2.5 shadow-lg transition-all text-sm';
            micBtn.innerHTML = '<i class="fas fa-stop"></i> <span>Listening...</span>';
        } else {
            micBtn.className = 'bg-brand-600 hover:bg-brand-500 text-white px-7 py-2.5 rounded-full font-bold flex items-center gap-2.5 shadow-lg shadow-brand-500/25 transition-all hover:scale-105 active:scale-95 text-sm';
            micBtn.innerHTML = '<i class="fas fa-microphone"></i> <span>Push to Talk</span>';
        }
    }

    // --- Interview Flow ---
    async function startInterview() {
        transcriptBox.innerHTML = '';
        addToTranscript('system', 'Interview session started. Initializing AI interviewer...');

        const startPrompt = `You are ${interviewState.interviewer.name}, a ${interviewState.interviewer.title}. 
        You are conducting a mock ${interviewState.experience} ${interviewState.role} interview. 
        Greet the candidate warmly by name if you know it (the candidate's name might be in the page context). 
        Ask a brief introductory question to get them comfortable. Keep it friendly and professional. 
        Be concise — 2-3 sentences max.`;

        try {
            const opening = await generateAIResponse([], startPrompt);
            addToTranscript('interviewer', opening);
            speakText(opening);
            if (window._showQuestion) window._showQuestion(opening);

            // Log for debugging
            console.log('Specialized Interview Context:', {
                role: interviewState.role,
                experience: interviewState.experience,
                tech_stack: interviewState.tech_stack
            });
        } catch (e) {
            console.error('Start interview error:', e);
            addToTranscript('system', 'Error connecting to AI. Check server and refresh.');
        }
    }

    async function processUserResponse(userText) {
        if (!userText.trim()) return;
        addToTranscript('user', userText);

        // Show AI thinking
        setAISpeakingState(true);
        const thinkEl = addThinking();

        try {
            const history = transcript.map(t => ({
                role: t.role === 'interviewer' ? 'assistant' : t.role,
                content: t.content
            }));

            const contextPrompt = `You are ${interviewState.interviewer.name}, conducting a ${interviewState.experience} ${interviewState.role} mock interview. 
            The candidate just said: "${userText}". 
            Respond naturally as a professional interviewer. 
            If their answer is good, acknowledge it briefly and ask the next relevant question. 
            Keep responses concise (2-4 sentences). 
            Progress the interview through: Introduction → Technical → System Design → Behavioral → Closing.`;

            const aiResp = await generateAIResponse(history, contextPrompt);
            thinkEl.remove();
            setAISpeakingState(false);
            addToTranscript('interviewer', aiResp);
            speakText(aiResp);
            if (window._showQuestion) window._showQuestion(aiResp);

        } catch (e) {
            thinkEl.remove();
            setAISpeakingState(false);
            console.error('AI response error:', e);
            addToTranscript('system', 'Connection issue. Please try again.');
        }
    }

    async function generateAIResponse(history, prompt) {
        const token = localStorage.getItem('access_token');
        const response = await fetch('/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({
                prompt,
                role: interviewState.role,
                experience: interviewState.experience,
                tech_stack: interviewState.tech_stack,
                skills: interviewState.skills
            })
        });
        if (!response.ok) throw new Error('API error ' + response.status);
        const data = await response.json();
        return data.text || data.response || 'I see. Could you elaborate on that?';
    }

    window._generateNextQuestion = async function () {
        const prompt = `You are ${interviewState.interviewer.name}. 
        Ask a fresh ${interviewState.experience} level question for a ${interviewState.role} interview. 
        Make it different from previous questions. Be specific and professional.`;
        try {
            const q = await generateAIResponse([], prompt);
            addToTranscript('interviewer', q);
            speakText(q);
            if (window._showQuestion) window._showQuestion(q);
        } catch (e) { }
    };

    // --- Transcript UI ---
    function addToTranscript(role, text) {
        transcript.push({ role, content: text });
        window._transcript = transcript;
        if (role !== 'system') {
            window._transcriptCount = transcript.filter(t => t.role !== 'system').length;
        }

        const div = document.createElement('div');

        if (role === 'interviewer') {
            div.className = 'flex flex-col gap-1';
            div.innerHTML = `
                <span class="text-[10px] font-bold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
                    <i class="fas fa-user-tie"></i> ${interviewState.interviewer.name}
                </span>
                <div class="bubble-ai px-3.5 py-2.5 text-sm text-white leading-relaxed">${escapeHtml(text)}</div>`;
        } else if (role === 'user') {
            div.className = 'flex flex-col gap-1 items-end';
            div.innerHTML = `
                <span class="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                    You <i class="fas fa-user"></i>
                </span>
                <div class="bubble-user px-3.5 py-2.5 text-sm text-white leading-relaxed max-w-xs">${escapeHtml(text)}</div>`;
        } else {
            div.innerHTML = `<div class="text-center text-[10px] text-gray-600 italic py-1">${escapeHtml(text)}</div>`;
        }

        transcriptBox.appendChild(div);
        transcriptBox.scrollTop = transcriptBox.scrollHeight;
    }
    window._addToTranscript = addToTranscript;

    function addThinking() {
        const div = document.createElement('div');
        div.className = 'flex flex-col gap-1';
        div.innerHTML = `
            <span class="text-[10px] font-bold text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
                <i class="fas fa-user-tie"></i> ${interviewState.interviewer.name}
            </span>
            <div class="bubble-ai px-3.5 py-2.5 flex items-center gap-2">
                <span class="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce"></span>
                <span class="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce" style="animation-delay:0.15s"></span>
                <span class="w-1.5 h-1.5 bg-brand-400 rounded-full animate-bounce" style="animation-delay:0.3s"></span>
            </div>`;
        transcriptBox.appendChild(div);
        transcriptBox.scrollTop = transcriptBox.scrollHeight;
        return div;
    }

    function escapeHtml(text) {
        const d = document.createElement('div');
        d.appendChild(document.createTextNode(text));
        return d.innerHTML;
    }

    // --- Text-to-Speech ---
    function speakText(text) {
        window.speechSynthesis.cancel();
        setAISpeakingState(true);

        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 0.95;
        utter.pitch = 1.0;

        // Pick a natural voice
        const preferred = ['Google UK English Female', 'Samantha', 'Karen', 'Victoria', 'Microsoft Zira'];
        let voice = null;
        for (const name of preferred) {
            voice = synthVoices.find(v => v.name.includes(name));
            if (voice) break;
        }
        if (!voice) voice = synthVoices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('female'));
        if (voice) utter.voice = voice;

        utter.onend = () => setAISpeakingState(false);
        utter.onerror = () => setAISpeakingState(false);

        window.speechSynthesis.speak(utter);
    }

    function setAISpeakingState(active) {
        if (window._setAISpeaking) window._setAISpeaking(active);
    }

    // --- Push to Talk ---
    if (micBtn) {
        micBtn.addEventListener('click', () => {
            if (!speechRecognition) return;
            if (isListening) {
                speechRecognition.stop();
            } else {
                try { speechRecognition.start(); }
                catch (e) { console.warn('SR start error:', e); }
            }
        });
    }

    init();
});
