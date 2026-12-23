/* ==========================================
   JARVIS 2.0 — LOCAL INTELLIGENCE ENGINE
   Local model + memory + weather + knowledge
========================================== */

const CONFIG = {
    model: "SmolLM2-360M-Instruct-q4f16_1-MLC",
    maxTokens: 500,
    temperature: 0.7
};

const STORAGE = {
    memory: "jarvis_v2_memory",
    history: "jarvis_v2_history"
};

const Jarvis = {

    engine: null,
    ready: false,
    loading: false,
    history: [],
    memory: {},
    busy: false,

    async init() {

        this.memory = this.load(STORAGE.memory, {});
        this.history = this.load(STORAGE.history, []);

        this.status("INITIALIZING");

        this.restoreChat();

        await this.initializeBrain();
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
        console.log("[JARVIS]", message);

        const element = document.querySelector(
            "#status, #systemStatus, .status-text"
        );

        if (element) element.textContent = message;
    },

    async initializeBrain() {

        if (this.loading || this.ready) return;

        this.loading = true;

        this.status("DOWNLOADING NEURAL ENGINE");

        try {

            const webllm = await import(
                "https://esm.run/@mlc-ai/web-llm"
            );

            this.status("LOADING LOCAL MODEL");

            this.engine = await webllm.CreateMLCEngine(
                CONFIG.model,
                {
                    initProgressCallback: (progress) => {

                        const percent = Math.round(
                            (progress.progress || 0) * 100
                        );

                        this.status(
                            `LOADING BRAIN ${percent}%`
                        );

                        console.log(progress.text);
                    }
                }
            );

            this.ready = true;

            this.status("NEURAL ENGINE ONLINE");

            this.addMessage(
                "assistant",
                "My neural engine is online. I'm ready."
            );

        } catch (error) {

            console.error(error);

            this.status("NEURAL ENGINE UNAVAILABLE");

            this.addMessage(
                "assistant",
                "I couldn't initialize my local brain. Your browser may not support the required WebGPU features, or your device may not have enough available memory."
            );

        } finally {

            this.loading = false;
        }
    },

    remember(key, value) {

        this.memory[key] = value;

        this.save(STORAGE.memory, this.memory);

        return "I'll remember that.";
    },

    recall() {

        return Object.entries(this.memory)
            .map(([key, value]) => `${key}: ${value}`)
            .join("\n");
    },

    addMessage(role, text) {

        this.history.push({
            role,
            text,
            time: Date.now()
        });

        this.history = this.history.slice(-80);

        this.save(STORAGE.history, this.history);

        const container = document.querySelector(
            "#chatMessages, #messages, .chat-messages, .messages"
        );

        if (!container) {
            console.log(role + ":", text);
            return;
        }

        const message = document.createElement("div");

        message.className =
            role === "user" ? "user-message" : "assistant-message";

        message.textContent = text;

        container.appendChild(message);

        container.scrollTop = container.scrollHeight;
    },

    restoreChat() {

        const container = document.querySelector(
            "#chatMessages, #messages, .chat-messages, .messages"
        );

        if (!container) return;

        this.history.slice(-30).forEach(item => {

            const message = document.createElement("div");

            message.className =
                item.role === "user"
                    ? "user-message"
                    : "assistant-message";

            message.textContent = item.text;

            container.appendChild(message);
        });
    },

    async getWeather() {

        return new Promise((resolve) => {

            if (!navigator.geolocation) {
                resolve("Location services are unavailable.");
                return;
            }

            navigator.geolocation.getCurrentPosition(
                async position => {

                    try {

                        const { latitude, longitude } = position.coords;

                        const url =
                            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;

                        const response = await fetch(url);

                        if (!response.ok) {
                            throw new Error("Weather request failed");
                        }

                        const data = await response.json();

                        const weather = data.current;

                        resolve(
                            `Current weather:
Temperature: ${weather.temperature_2m}°C
Feels like: ${weather.apparent_temperature}°C
Humidity: ${weather.relative_humidity_2m}%
Wind: ${weather.wind_speed_10m} km/h
Weather code: ${weather.weather_code}`
                        );

                    } catch {

                        resolve("I couldn't retrieve the weather.");
                    }

                },

                () => resolve(
                    "I need your location permission to check the weather."
                )
            );
        });
    },

    async searchKnowledge(query) {

        try {

            const url =
                "https://en.wikipedia.org/w/api.php?" +
                new URLSearchParams({
                    action: "query",
                    list: "search",
                    srsearch: query,
                    format: "json",
                    origin: "*"
                });

            const response = await fetch(url);

            const data = await response.json();

            const results = data.query.search.slice(0, 3);

            if (!results.length) {
                return "No relevant Wikipedia information found.";
            }

            return results.map(result =>
                result.title + ": " +
                result.snippet.replace(/<[^>]*>/g, "")
            ).join("\n\n");

        } catch {

            return "Knowledge search is temporarily unavailable.";
        }
    },

    async think(question) {

        if (!this.ready) {
            return "My local neural engine isn't ready yet.";
        }

        const lower = question.toLowerCase();

        let externalContext = "";

        if (
            lower.includes("weather") ||
            lower.includes("temperature")
        ) {

            externalContext = await this.getWeather();

        } else if (
            lower.includes("who is") ||
            lower.includes("what is") ||
            lower.includes("tell me about") ||
            lower.includes("history of")
        ) {

            externalContext = await this.searchKnowledge(question);
        }

        const memoryContext = this.recall();

        const messages = [

            {
                role: "system",

                content: `
You are JARVIS, an intelligent personal AI assistant.

Your responsibilities:
- Understand natural human language.
- Answer questions clearly and accurately.
- Reason through difficult problems.
- Explain complicated subjects simply when needed.
- Ask clarifying questions when necessary.
- Never invent facts or pretend to know something.
- Admit uncertainty.
- Use available external information when relevant.
- Remember the user's stored information.

USER MEMORY:
${memoryContext || "No memories stored."}

EXTERNAL INFORMATION:
${externalContext || "No external information retrieved."}

IMPORTANT:
External information may be incomplete.
Distinguish verified information from your own reasoning.
Do not claim to have performed actions you haven't performed.
`
            },

            ...this.history
                .slice(-12)
                .map(item => ({
                    role: item.role,
                    content: item.text
                })),

            {
                role: "user",
                content: question
            }

        ];

        const result = await this.engine.chat.completions.create({
            messages,
            temperature: CONFIG.temperature,
            max_tokens: CONFIG.maxTokens
        });

        return result.choices[0].message.content;
    },

    async send(question) {

        if (!question || this.busy) return;

        question = question.trim();

        if (!question) return;

        this.busy = true;

        this.addMessage("user", question);

        this.status("THINKING");

        try {

            const rememberMatch = question.match(
                /^remember that (.+?) is (.+)$/i
            );

            if (rememberMatch) {

                const response = this.remember(
                    rememberMatch[1],
                    rememberMatch[2]
                );

                this.addMessage("assistant", response);

                return;
            }

            const answer = await this.think(question);

            this.addMessage("assistant", answer);

            if (window.speechSynthesis) {
                this.speak(answer);
            }

        } catch (error) {

            console.error(error);

            this.addMessage(
                "assistant",
                "I encountered a problem while processing that request."
            );

        } finally {

            this.busy = false;

            this.status(
                this.ready ? "NEURAL ENGINE ONLINE" : "OFFLINE"
            );
        }
    },

    speak(text) {

        if (!window.speechSynthesis) return;

        speechSynthesis.cancel();

        const speech = new SpeechSynthesisUtterance(text);

        speech.lang = "en-GB";
        speech.rate = 1;
        speech.pitch = 0.9;

        speechSynthesis.speak(speech);
    }
};


/* ==========================================
   CONNECT CHAT INTERFACE
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const input = document.querySelector(
        "#userInput, #messageInput, #chatInput, textarea"
    );

    const form = document.querySelector(
        "#chatForm, form"
    );

    const button = document.querySelector(
        "#sendButton, #sendBtn, .send-button"
    );

    function sendInput(event) {

        if (event) event.preventDefault();

        if (!input) return;

        const question = input.value.trim();

        if (!question) return;

        input.value = "";

        Jarvis.send(question);
    }

    if (form) {
        form.addEventListener("submit", sendInput);
    }

    if (button && !form) {
        button.addEventListener("click", sendInput);
    }

    Jarvis.init();

});


window.Jarvis = Jarvis;
