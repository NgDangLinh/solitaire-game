/**
 * audio.js - Hệ thống âm thanh tổng hợp bằng Web Audio API
 * Tự động tạo âm thanh thực tế mà không cần bất kỳ file âm thanh ngoài nào.
 */
class AudioManager {
    constructor() {
        this.ctx = null;
        this.isMuted = false;
        // Khôi phục trạng thái mute từ LocalStorage nếu có
        const savedMute = localStorage.getItem('solitaire_muted');
        if (savedMute !== null) {
            this.isMuted = savedMute === 'true';
        }
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('solitaire_muted', this.isMuted);
        return this.isMuted;
    }

    // Tiếng xào bài (nhanh, rột rẹt chân thực)
    playShuffle() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const count = 8;
        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                this._playNoiseSnap(0.04, 1800 + Math.random() * 800, 0.08);
            }, i * 35);
        }
    }

    // Tiếng lật bài (tiếng phẩy nhẹ của giấy cứng)
    playFlip() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        this._playTone(400, 750, 0.06, 'sine', 0.15);
        this._playNoiseSnap(0.03, 2400, 0.08);
    }

    // Tiếng đặt bài vào vị trí thành công (tiếng cạch đầm nhẹ)
    playPlace() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        this._playTone(220, 110, 0.07, 'triangle', 0.2);
        this._playNoiseSnap(0.02, 1200, 0.1);
    }

    // Tiếng đưa bài lên ô đích Foundation (tiếng chuông vui tai)
    playScore() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        notes.forEach((freq, idx) => {
            setTimeout(() => {
                this._playTone(freq, freq * 1.05, 0.14, 'sine', 0.18);
            }, idx * 45);
        });
    }

    // Tiếng nước đi không hợp lệ (tiếng gõ nhẹ cảnh báo)
    playInvalid() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        this._playTone(160, 100, 0.12, 'sawtooth', 0.12);
    }

    // Tiếng hoàn tác (Undo)
    playUndo() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        this._playTone(600, 300, 0.09, 'sine', 0.14);
    }

    // Nhạc chiến thắng khi hoàn thành ván bài
    playVictory() {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        const fanfare = [
            { f: 523.25, d: 0.12 }, // C5
            { f: 659.25, d: 0.12 }, // E5
            { f: 783.99, d: 0.12 }, // G5
            { f: 1046.50, d: 0.35 } // C6
        ];

        let delay = 0;
        fanfare.forEach(item => {
            setTimeout(() => {
                this._playTone(item.f, item.f, item.d, 'triangle', 0.25);
            }, delay * 1000);
            delay += item.d + 0.03;
        });
    }

    // Helper: Phát âm thanh sóng dao động
    _playTone(startFreq, endFreq, duration, type = 'sine', volume = 0.2) {
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), this.ctx.currentTime + duration);

            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) {
            // Không làm gián đoạn game nếu âm thanh gặp sự cố
        }
    }

    // Helper: Tạo tiếng ma sát / tiếng giấy sột soạt bằng Noise Buffer
    _playNoiseSnap(duration, filterFreq = 2000, volume = 0.1) {
        try {
            const bufferSize = this.ctx.sampleRate * duration;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);
            filter.Q.setValueAtTime(1.5, this.ctx.currentTime);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);

            noise.start();
        } catch (e) {
            // Bỏ qua lỗi âm thanh nền
        }
    }
}
