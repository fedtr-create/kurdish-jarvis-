/* ==========================================
   J.A.R.V.I.S. 2.1
   CUSTOM INTELLIGENCE CORE
   No AI APIs. No paid services.
========================================== */

const Jarvis = {

    version: "2.1",

    memory: {},
    history: [],

    busy: false,
    listening: false,
    speaking: false,

    recognition: null,

    /* ======================================
       INITIALIZATION
    ====================================== */

    init() {

        this.memory = this.load("jarvis_memory", {});
        this.history = this.load("jarvis_history", []);

        this.bindInterface();
        this.restoreMessages();
        this.initializeVoice();

        this.status("SYSTEM ONLINE");

        console.log("JARVIS 2.1 initialized.");
    },

    load(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key)) ?? fallback;
        } catch {
            return fallback;
        }
    },

    save(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    },

    status(message) {

        const element = document.getElementById("system-status");

        if (element) {
            element.textContent = message;
        }
    },

    voiceStatus(message) {

        const element = document.getElementById("voice-status");

        if (element) {
            element.textContent = message;
        }
    },

    /* ======================================
       INTERFACE
    ====================================== */

    bindInterface() {

        const input = document.getElementById("user-input");
        const send = document.getElementById("send-button");
        const voice = document.getElementById("voice-button");
        const clear = document.getElementById("clear-chat");

        send.addEventListener("click", () => this.send());

        input.addEventListener("keydown", event => {

            if (event.key === "Enter") {
                this.send();
            }

        });

        voice.addEventListener("click", () => this.toggleListening());

        clear.addEventListener("click", () => this.clearChat());

    },

    addMessage(role, text, save = true) {

        const container = document.getElementById("chat-messages");

        const message = document.createElement("div");

        message.className =
            role === "user"
                ? "message user-message"
                : "message jarvis-message";

        const avatar = document.createElement("div");
        avatar.className = "message-avatar";
        avatar.textContent = role === "user" ? "U" : "J";

        const content = document.createElement("div");
        content.className = "message-content";

        const sender = document.createElement("span");
        sender.className = "sender";
        sender.textContent = role === "user" ? "YOU" : "JARVIS";

        const paragraph = document.createElement("p");
        paragraph.textContent = text;

        content.appendChild(sender);
        content.appendChild(paragraph);

        message.appendChild(avatar);
        message.appendChild(content);

        container.appendChild(message);

        container.scrollTop = container.scrollHeight;

        if (save) {

            this.history.push({
                role,
                text,
                time: Date.now()
            });

            this.history = this.history.slice(-100);

            this.save("jarvis_history", this.history);
        }

    },

    restoreMessages() {

        const container = document.getElementById("chat-messages");

        this.history.slice(-30).forEach(item => {

            this.addMessage(item.role, item.text, false);

        });

    },

    clearChat() {

        this.history = [];

        this.save("jarvis_history", []);

        document.getElementById("chat-messages").innerHTML = "";

        this.addMessage(
            "assistant",
            "Conversation cleared. My long-term memory remains intact."
        );

    },

    /* ======================================
       VOICE SYSTEM
    ====================================== */

    initializeVoice() {

        if (!("speechSynthesis" in window)) {

            this.voiceStatus("VOICE OUTPUT UNAVAILABLE");

            return;
        }

        window.speechSynthesis.getVoices();

        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.getVoices();
        };

        this.voiceStatus("VOICE READY");

    },

    speak(text) {

        if (!window.speechSynthesis) return;

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        const voices = window.speechSynthesis.getVoices();

        const preferred =
            voices.find(v => v.lang === "en-GB") ||
            voices.find(v => v.lang.startsWith("en")) ||
            null;

        if (preferred) {
            utterance.voice = preferred;
        }

        utterance.lang = "en-GB";
        utterance.rate = 0.94;
        utterance.pitch = 0.88;
        utterance.volume = 1;

        utterance.onstart = () => {
            this.speaking = true;
            this.voiceStatus("JARVIS SPEAKING");
        };

        utterance.onend = () => {
            this.speaking = false;
            this.voiceStatus("VOICE READY");
        };

        utterance.onerror = () => {
            this.speaking = false;
            this.voiceStatus("VOICE ERROR");
        };

        window.speechSynthesis.speak(utterance);

    },

    initializeRecognition() {

        const Recognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!Recognition) return false;

        this.recognition = new Recognition();

        this.recognition.lang = "en-US";
        this.recognition.continuous = false;
        this.recognition.interimResults = false;

        this.recognition.onstart = () => {

            this.listening = true;

            this.voiceStatus("LISTENING");

        };

        this.recognition.onresult = event => {

            const transcript =
                event.results[0][0].transcript;

            document.getElementById("user-input").value = transcript;

            this.send();

        };

        this.recognition.onerror = event => {

            this.listening = false;

            this.voiceStatus("VOICE INPUT ERROR");

            console.log("Voice recognition:", event.error);

        };

        this.recognition.onend = () => {

            this.listening = false;

            this.voiceStatus("VOICE READY");

        };

        return true;

    },

    toggleListening() {

        if (!this.recognition) {

            if (!this.initializeRecognition()) {

                this.addMessage(
                    "assistant",
                    "Voice input is not supported by this browser. You can still type to me and use voice output."
                );

                return;
            }

        }

        if (this.listening) {

            this.recognition.stop();

        } else {

            try {
                this.recognition.start();
            } catch (error) {
                console.log(error);
            }

        }

    },

    /* ======================================
       MEMORY SYSTEM
    ====================================== */

    remember(key, value) {

        this.memory[key.toLowerCase()] = value;

        this.save("jarvis_memory", this.memory);

        return `Information stored. I will remember that ${key} is ${value}.`;

    },

    recall(key) {

        if (key) {

            const value = this.memory[key.toLowerCase()];

            return value
                ? `${key}: ${value}`
                : "I don't have that information in my memory.";

        }

        const entries = Object.entries(this.memory);

        if (!entries.length) {
            return "My long-term memory is currently empty.";
        }

        return entries.map(([key, value]) =>
            `${key}: ${value}`
        ).join("\n");

    },

    /* ======================================
       MATHEMATICAL REASONING
    ====================================== */

    calculate(expression) {

        const cleaned = expression
            .replace(/what is|calculate|solve|equals|equal to/gi, "")
            .replace(/plus/gi, "+")
            .replace(/minus/gi, "-")
            .replace(/multiplied by/gi, "*")
            .replace(/times/gi, "*")
            .replace(/divided by/gi, "/")
            .replace(/percent of/gi, "% of")
            .trim();

        if (!/^[0-9+\-*/().%\s]+$/.test(cleaned)) {
            return null;
        }

        try {

            const result = Function(
                '"use strict"; return (' + cleaned + ')'
            )();

            if (!Number.isFinite(result)) return null;

            return result;

        } catch {

            return null;
        }

    },

    /* ======================================
       WEATHER SYSTEM
    ====================================== */

    async weather() {

        if (!navigator.geolocation) {

            return "Your browser does not provide location services.";

        }

        return new Promise(resolve => {

            navigator.geolocation.getCurrentPosition(

                async position => {

                    try {

                        const lat = position.coords.latitude;
                        const lon = position.coords.longitude;

                        const url =
                            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;

                        const response = await fetch(url);

                        if (!response.ok) {
                            throw new Error("Weather unavailable");
                        }

                        const data = await response.json();

                        const current = data.current;

                        const conditions = {
                            0: "Clear sky",
                            1: "Mainly clear",
                            2: "Partly cloudy",
                            3: "Overcast",
                            45: "Fog",
                            48: "Depositing rime fog",
                            51: "Light drizzle",
                            53: "Moderate drizzle",
                            55: "Heavy drizzle",
                            61: "Light rain",
                            63: "Moderate rain",
                            65: "Heavy rain",
                            71: "Light snow",
                            73: "Moderate snow",
                            75: "Heavy snow",
                            80: "Rain showers",
                            95: "Thunderstorm"
                        };

                        resolve(
                            `Here is your current weather report.

Conditions: ${conditions[current.weather_code] || "Unknown"}

Temperature: ${current.temperature_2m}°C

Feels like: ${current.apparent_temperature}°C

Humidity: ${current.relative_humidity_2m}%

Wind speed: ${current.wind_speed_10m} km/h`
                        );

                    } catch {

                        resolve("I couldn't retrieve the current weather.");

                    }

                },

                () => {

                    resolve(
                        "I need location permission to retrieve your local weather."
                    );

                }

            );

        });

    },

    /* ======================================
       KNOWLEDGE SYSTEM
    ====================================== */

    async knowledge(question) {

        try {

            const searchURL =
                "https://en.wikipedia.org/w/api.php?" +
                new URLSearchParams({

                    action: "query",
                    list: "search",
                    srsearch: question,
                    srlimit: "3",
                    format: "json",
                    origin: "*"

                });

            const searchResponse = await fetch(searchURL);

            const searchData = await searchResponse.json();

            const results = searchData.query.search;

            if (!results.length) {

                return null;

            }

            const title = results[0].title;

            const summaryURL =
                "https://en.wikipedia.org/api/rest_v1/page/summary/" +
                encodeURIComponent(title);

            const summaryResponse = await fetch(summaryURL);

            if (!summaryResponse.ok) {

                return results[0].snippet.replace(/<[^>]*>/g, "");

            }

            const summary = await summaryResponse.json();

            return `${summary.title}

${summary.extract}

Source: Wikipedia`;

        } catch {

            return null;

        }

    },

    /* ======================================
       REASONING ENGINE
    ====================================== */

    async think(question) {

        const q = question.toLowerCase().trim();

        /* GREETINGS */

        if (/^(hello|hi|hey|good morning|good evening|good afternoon)[!. ]*$/i.test(q)) {

            return "Good day. I'm online and ready to assist you. What shall we work on?";

        }

        /* IDENTITY */

        if (
            q.includes("who are you") ||
            q.includes("what are you")
        ) {

            return "I am JARVIS, a custom-built personal intelligence system. I use programmed reasoning, persistent memory, mathematical operations and external knowledge retrieval.";

        }

        /* TIME */

        if (q.includes("what time") || q === "time") {

            return `The current time on your device is ${new Date().toLocaleTimeString()}.`;

        }

        /* DATE */

        if (q.includes("what date") || q.includes("today's date")) {

            return `Today is ${new Date().toDateString()}.`;

        }

        /* MEMORY */

        const rememberMatch = q.match(
            /^remember that (.+?) is (.+)$/i
        );

        if (rememberMatch) {

            return this.remember(
                rememberMatch[1],
                rememberMatch[2]
            );

        }

        if (
            q.includes("what do you remember") ||
            q.includes("show your memory")
        ) {

            return this.recall();

        }

        const recallMatch = q.match(
            /what do you know about (.+)/i
        );

        if (recallMatch) {

            return this.recall(recallMatch[1].trim());

        }

        /* WEATHER */

        if (
            q.includes("weather") ||
            q.includes("temperature outside") ||
            q.includes("is it raining")
        ) {

            return await this.weather();

        }

        /* MATH */

        if (
            /\d/.test(q) &&
            /(plus|minus|times|divided|calculate|solve|what is|[\+\-*\/])/.test(q)
        ) {

            const result = this.calculate(q);

            if (result !== null) {

                return `I've calculated the result.

Answer: ${result}`;

            }

        }

        /* KNOWLEDGE */

        const knowledgeTriggers = [
            "who is",
            "what is",
            "what are",
            "who was",
            "what was",
            "explain",
            "tell me about",
            "history of",
            "how does",
            "how do"
        ];

        if (knowledgeTriggers.some(trigger => q.includes(trigger))) {

            const result = await this.knowledge(question);

            if (result) return result;

        }

        /* LOGICAL FALLBACK */

        if (q.includes("help me")) {

            return "Certainly. Explain what you're trying to accomplish, and I'll help you break it into smaller problems.";

        }

        if (q.includes("thank you") || q.includes("thanks")) {

            return "You're welcome. Always happy to assist.";

        }

        return "I understand that you're asking: " +
            question +
            "\n\nMy current reasoning system doesn't yet have enough information or a specialized procedure to answer that reliably. I won't invent an answer. My next development goal is expanding my language understanding and knowledge retrieval.";

    },

    /* ======================================
       MESSAGE PROCESSING
    ====================================== */

    async send() {

        if (this.busy) return;

        const input = document.getElementById("user-input");

        const question = input.value.trim();

        if (!question) return;

        input.value = "";

        this.busy = true;

        this.addMessage("user", question);

        this.status("PROCESSING");

        try {

            const answer = await this.think(question);

            this.addMessage("assistant", answer);

            this.speak(answer);

        } catch (error) {

            console.error(error);

            const fallback =
                "I encountered an error while processing that request.";

            this.addMessage("assistant", fallback);

            this.speak(fallback);

        } finally {

            this.busy = false;

            this.status("SYSTEM ONLINE");

        }

    }

};


/* ==========================================
   START JARVIS
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    Jarvis.init();

});

window.Jarvis = Jarvis;
