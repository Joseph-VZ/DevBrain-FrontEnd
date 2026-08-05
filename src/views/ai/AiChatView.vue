<template>
  <main class="ai-page min-h-screen text-[var(--color-text)]">
    <!-- Fondos decorativos -->
    <div class="page-background"></div>
    <div class="page-grid"></div>

    <div class="relative mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">

      <!-- Navegación superior -->
      <div class="top-navigation">
        <button
          type="button"
          class="back-button"
          @click="goBack"
        >
          

          <span>
            Regresar
          </span>
        </button>

      </div>

      <!-- Encabezado -->
      <header class="hero-panel">
        <div class="hero-glow hero-glow-one"></div>
        <div class="hero-glow hero-glow-two"></div>

        <div class="hero-content">
          <div class="hero-label">
            <span class="hero-label-icon">✦</span>
            Inteligencia artificial
          </div>

          <h1 class="hero-title">
            DevBrain
            <span>IA</span>
          </h1>

          <p class="hero-description">
            Realiza preguntas sobre las decisiones de tu proyecto y encuentra
            rápidamente el contexto técnico que necesitas.
          </p>

          <div class="hero-features">
            <span>
              <span class="feature-dot"></span>
              Análisis del proyecto
            </span>

            <span>
              <span class="feature-dot"></span>
              Fuentes relacionadas
            </span>

            <span>
              <span class="feature-dot"></span>
              Respuestas contextuales
            </span>
          </div>
        </div>

        <div class="ai-orbit">
          <div class="orbit orbit-one"></div>
          <div class="orbit orbit-two"></div>
          <div class="orbit orbit-three"></div>

          <div class="ai-core">
            <span>✦</span>
          </div>
        </div>
      </header>

      <!-- Contenedor principal -->
      <section class="chat-section">

        <!-- Barra superior del chat -->
        <div class="chat-header">
          <div class="chat-header-identity">
            <div class="assistant-avatar">
              <span>✦</span>
            </div>

            <div>
              <h2>
                Asistente de proyecto
              </h2>

              <div class="assistant-status">
                <span class="assistant-status-dot"></span>
                DevBrain IA disponible
              </div>
            </div>
          </div>

          <div class="message-counter">
            {{ messages.length }}
            {{ messages.length === 1 ? 'mensaje' : 'mensajes' }}
          </div>
        </div>

        <!-- Chat -->
        <div
          ref="chatContainer"
          class="chat-container"
        >

          <!-- Sin mensajes -->
          <div
            v-if="messages.length === 0"
            class="empty-conversation"
          >
            <div class="empty-conversation-visual">
              <div class="empty-ring empty-ring-one"></div>
              <div class="empty-ring empty-ring-two"></div>

              <div class="empty-conversation-icon">
                ✦
              </div>
            </div>

            <p class="empty-label">
              Nueva conversación
            </p>

            <h3>
              Aún no hay conversación
            </h3>

            <p>
              Pregunta cualquier cosa sobre las decisiones de tu proyecto.
              DevBrain IA utilizará el contexto disponible para responder.
            </p>

            <div class="suggestion-container">
              <span class="suggestion-title">
                Preguntas recomendadas para este proyecto:
              </span>

              <div class="suggestion-list">
                <button
                  v-for="(suggestion, index) in suggestions"
                  :key="index"
                  type="button"
                  class="suggestion-button"
                  @click="askSuggestion(suggestion)"
                >
                  {{ suggestion }}
                </button>
              </div>
            </div>
          </div>

          <!-- Conversación -->
          <div
            v-else
            class="conversation-list"
          >

            <div
              v-for="(message, index) in messages"
              :key="index"
              class="message-row"
              :class="message.role === 'user'
                ? 'message-row-user'
                : 'message-row-assistant'"
            >

              <!-- Avatar IA -->
              <div
                v-if="message.role !== 'user'"
                class="message-avatar assistant-message-avatar"
              >
                ✦
              </div>

              <div
                class="message-bubble"
                :class="message.role === 'user'
                  ? 'user-message'
                  : 'assistant-message'"
              >

                <div class="message-heading">
                  <span>
                    {{
                      message.role === "user"
                        ? "Tú"
                        : "DevBrain IA"
                    }}
                  </span>

                  <span class="message-role">
                    {{
                      message.role === "user"
                        ? "Pregunta"
                        : "Respuesta"
                    }}
                  </span>
                </div>

                <p class="message-content">
                  {{ message.content }}
                </p>

                <!-- Fuentes -->
                <div
                  v-if="message.sources && message.sources.length"
                  class="sources-container"
                >
                  <div class="sources-heading">
                    <span class="sources-icon">⌘</span>

                    <span>
                      Decisiones relacionadas
                    </span>
                  </div>

                  <div class="sources-list">
                    <button
                      v-for="source in message.sources"
                      :key="source.id"
                      type="button"
                      class="source-button"
                      @click="goToSource(source.id)"
                    >

                      <span class="source-title">
                        {{ source.title }}
                      </span>

                      <span class="source-arrow">
                        →
                      </span>
                    </button>
                  </div>
                </div>

              </div>

              <!-- Avatar usuario -->
              <div
                v-if="message.role === 'user'"
                class="message-avatar user-message-avatar"
              >
                Tú
              </div>

            </div>

            <!-- Cargando -->
            <div
              v-if="loading"
              class="message-row message-row-assistant"
            >
              <div class="message-avatar assistant-message-avatar">
                ✦
              </div>

              <div class="thinking-message">
                <div class="thinking-header">
                  <span>DevBrain IA</span>

                  <span class="thinking-status">
                    Analizando proyecto
                  </span>
                </div>

                <div class="thinking-content">
                  <span>
                    DevBrain IA está pensando
                  </span>

                  <div class="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

        <!-- Error -->
        <div
          v-if="error"
          class="error-message"
        >
          <div class="error-icon">
            !
          </div>

          <div>
            <strong>
              No se pudo obtener una respuesta
            </strong>

            <p>
              {{ error }}
            </p>
          </div>
        </div>

        <!-- Entrada de pregunta -->
        <div class="question-area">
          <div class="question-box">
            <textarea
              v-model="question"
              rows="3"
              class="question-input"
              placeholder="Escribe una pregunta sobre las decisiones del proyecto..."
              @keydown.enter.exact.prevent="sendQuestion"
              @keydown.enter.shift.stop
            />

            <div class="question-footer">
              <span class="keyboard-hint">
                <kbd>Enter</kbd>
                para enviar

                <span class="keyboard-separator">·</span>

                <kbd>Shift</kbd>
                +
                <kbd>Enter</kbd>
                para nueva línea
              </span>

              <span
                class="character-status"
                :class="{ 'character-status-active': question.trim() }"
              >
                {{ question.length }} caracteres
              </span>
            </div>
          </div>

          <button
            class="send-button"
            :disabled="loading || !question.trim()"
            @click="sendQuestion"
          >
            <span
              v-if="!loading"
              class="send-button-content"
            >
              <span class="send-icon">
                ↑
              </span>

              <span>Preguntar</span>
            </span>

            <span
              v-else
              class="send-button-content"
            >
              <span class="send-loading"></span>

              <span>...</span>
            </span>
          </button>
        </div>

        <div class="privacy-message">
          <span>✦</span>

          Las respuestas se generan utilizando las decisiones y el contexto
          almacenado en este proyecto.
        </div>

      </section>
    </div>
  </main>
</template>

<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { queryAI } from '@/services/aiService'
import { decisionService } from '@/services/decisionService'


// Router
const route = useRoute()
const router = useRouter()


// Regresar a la página anterior
const goBack = () => {
  router.back()
}


// Navega al detalle de una decisión citada por la IA
const goToSource = (decisionId) => {
  router.push({
    name: 'decision-detail',
    params: { projectId, decisionId },
  })
}


// ID del proyecto desde la URL
const projectId = Number(route.params.projectId)


// Estado del chat
const question = ref('')

const messages = ref([])

const loading = ref(false)

const error = ref('')


// Referencia del contenedor del chat
const chatContainer = ref(null)


// Preguntas recomendadas. Arrancan genéricas y se afinan con las
// decisiones reales del proyecto (ver loadSuggestions).
const suggestions = ref([
  '¿Cuáles son las decisiones más importantes del proyecto?',
  '¿Qué decisiones siguen pendientes?',
  'Resume el contexto técnico del proyecto',
])

// Al hacer clic en una recomendación, la enviamos directo.
const askSuggestion = (text) => {
  question.value = text
  sendQuestion()
}

const loadSuggestions = async () => {
  try {
    const { data } = await decisionService.getDecisions(projectId)
    const decisions = Array.isArray(data) ? data : []

    if (!decisions.length) return

    // Preguntas construidas a partir de las decisiones más recientes.
    const fromDecisions = decisions
      .slice(0, 2)
      .map((decision) => `¿Por qué se decidió "${decision.title}"?`)

    const hasObsolete = decisions.some((decision) => decision.status === 'obsoleta')

    const generic = [
      '¿Qué decisiones siguen pendientes de votación?',
      hasObsolete
        ? '¿Qué decisiones quedaron obsoletas y por qué?'
        : 'Resume las decisiones más recientes del proyecto',
    ]

    suggestions.value = [...fromDecisions, ...generic].slice(0, 4)
  } catch {
    // Si falla la carga, se quedan las sugerencias genéricas por defecto.
  }
}


// Enviar pregunta
const sendQuestion = async () => {

  const text = question.value.trim()

  if (!text || loading.value) return


  // Limpiar errores anteriores
  error.value = ''


  // Agregar mensaje del usuario
  messages.value.push({
    role: 'user',
    content: text,
  })


  // Limpiar input
  question.value = ''


  loading.value = true


  await scrollToBottom()


  try {

    const response = await queryAI(
      projectId,
      text
    )


    messages.value.push({
      role: 'assistant',
      content: response.answer,
      sources: response.sources || [],
    })


  } catch (err) {

    console.error(err)


    error.value =
      err.response?.data?.error ||
      'Unable to get response from AI.'


  } finally {

    loading.value = false

    await scrollToBottom()

  }

}


// Scroll automático
const scrollToBottom = async () => {

  await nextTick()


  if (chatContainer.value) {

    chatContainer.value.scrollTop =
      chatContainer.value.scrollHeight

  }

}


// Preparar vista
onMounted(() => {

  scrollToBottom()
  loadSuggestions()

})
</script>

<style scoped>
.ai-page {
  position: relative;
  overflow-x: hidden;
  background: var(--color-void);
}

.page-background {
  position: fixed;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(
      circle at 8% 15%,
      rgba(47, 230, 200, 0.1),
      transparent 28%
    ),
    radial-gradient(
      circle at 88% 8%,
      rgba(123, 123, 255, 0.2),
      transparent 32%
    ),
    radial-gradient(
      circle at 50% 100%,
      rgba(123, 123, 255, 0.08),
      transparent 35%
    );
}

.page-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.12;
  background-image:
    linear-gradient(
      rgba(255, 255, 255, 0.035) 1px,
      transparent 1px
    ),
    linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.035) 1px,
      transparent 1px
    );
  background-size: 52px 52px;
  mask-image:
    linear-gradient(
      to bottom,
      transparent,
      black 20%,
      transparent 88%
    );
}

.top-navigation {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.back-button {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  gap: 0.65rem;
  border-radius: 0.8rem;
  border: 1px solid rgba(255, 255, 255, 0.11);
  background: rgba(255, 255, 255, 0.035);
  padding: 0 1rem;
  color: var(--color-muted);
  font-size: 0.85rem;
  font-weight: 700;
  backdrop-filter: blur(12px);
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.back-button:hover {
  transform: translateX(-3px);
  border-color: rgba(123, 123, 255, 0.4);
  background: rgba(123, 123, 255, 0.08);
  color: var(--color-text);
}

.back-icon {
  color: var(--color-iris);
  font-size: 1.15rem;
  transition: transform 0.2s ease;
}

.back-button:hover .back-icon {
  transform: translateX(-2px);
}

.project-indicator {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  border-radius: 9999px;
  border: 1px solid rgba(47, 230, 200, 0.16);
  background: rgba(47, 230, 200, 0.055);
  padding: 0.55rem 0.85rem;
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.project-indicator-dot {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 10px var(--color-teal);
}

.hero-panel {
  position: relative;
  display: flex;
  min-height: 245px;
  align-items: center;
  justify-content: space-between;
  gap: 3rem;
  overflow: hidden;
  border-radius: 1.4rem;
  border: 1px solid rgba(123, 123, 255, 0.2);
  background:
    linear-gradient(
      125deg,
      rgba(23, 26, 56, 0.97),
      rgba(10, 11, 32, 0.9)
    );
  padding: 2.5rem;
  box-shadow:
    0 28px 80px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.035);
}

.hero-panel::before {
  position: absolute;
  inset: 0;
  content: "";
  pointer-events: none;
  background:
    linear-gradient(
      90deg,
      rgba(123, 123, 255, 0.05) 1px,
      transparent 1px
    ),
    linear-gradient(
      rgba(123, 123, 255, 0.05) 1px,
      transparent 1px
    );
  background-size: 40px 40px;
  mask-image:
    linear-gradient(
      90deg,
      black,
      transparent 78%
    );
}

.hero-glow {
  position: absolute;
  border-radius: 9999px;
  pointer-events: none;
}

.hero-glow-one {
  right: -8rem;
  top: -10rem;
  width: 28rem;
  height: 28rem;
  border: 1px solid rgba(123, 123, 255, 0.17);
  box-shadow:
    inset 0 0 90px rgba(123, 123, 255, 0.1),
    0 0 80px rgba(123, 123, 255, 0.08);
}

.hero-glow-two {
  right: 8rem;
  bottom: -8rem;
  width: 18rem;
  height: 18rem;
  background: rgba(47, 230, 200, 0.07);
  filter: blur(50px);
}

.hero-content {
  position: relative;
  z-index: 2;
  max-width: 700px;
}

.hero-label {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: var(--color-iris);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.hero-label-icon {
  display: grid;
  width: 1.5rem;
  height: 1.5rem;
  place-items: center;
  border-radius: 0.45rem;
  background: rgba(123, 123, 255, 0.13);
  box-shadow: 0 0 20px rgba(123, 123, 255, 0.18);
}

.hero-title {
  margin-top: 0.9rem;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 6vw, 4rem);
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.055em;
}

.hero-title span {
  background:
    linear-gradient(
      120deg,
      var(--color-iris),
      #72e4f2
    );
  background-clip: text;
  color: transparent;
}

.hero-description {
  max-width: 650px;
  margin-top: 1.15rem;
  color: var(--color-muted);
  font-size: 0.95rem;
  line-height: 1.75;
}

.hero-features {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin-top: 1.5rem;
}

.hero-features > span {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.075);
  background: rgba(255, 255, 255, 0.03);
  padding: 0.45rem 0.7rem;
  color: var(--color-muted);
  font-size: 0.68rem;
}

.feature-dot {
  width: 0.33rem;
  height: 0.33rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 7px var(--color-teal);
}

.ai-orbit {
  position: relative;
  z-index: 2;
  display: grid;
  width: 10rem;
  height: 10rem;
  flex-shrink: 0;
  place-items: center;
}

.orbit {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.25);
}

.orbit::after {
  position: absolute;
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 9999px;
  content: "";
}

.orbit-one {
  inset: 0;
  animation: rotate 14s linear infinite;
}

.orbit-one::after {
  left: 50%;
  top: -0.28rem;
  background: var(--color-iris);
  box-shadow: 0 0 12px var(--color-iris);
}

.orbit-two {
  inset: 1.35rem;
  border-color: rgba(47, 230, 200, 0.22);
  animation: rotate-reverse 10s linear infinite;
}

.orbit-two::after {
  bottom: 0.3rem;
  right: 0.1rem;
  background: var(--color-teal);
  box-shadow: 0 0 12px var(--color-teal);
}

.orbit-three {
  inset: 2.7rem;
  border-color: rgba(255, 255, 255, 0.1);
  animation: rotate 7s linear infinite;
}

.ai-core {
  display: grid;
  width: 3.8rem;
  height: 3.8rem;
  place-items: center;
  border-radius: 1.1rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      var(--color-teal)
    );
  color: #08091a;
  font-size: 1.6rem;
  box-shadow:
    0 20px 45px rgba(123, 123, 255, 0.3),
    0 0 40px rgba(47, 230, 200, 0.12);
}

.chat-section {
  overflow: hidden;
  border-radius: 1.35rem;
  border: 1px solid rgba(255, 255, 255, 0.09);
  background:
    linear-gradient(
      150deg,
      rgba(17, 19, 43, 0.93),
      rgba(10, 11, 31, 0.88)
    );
  box-shadow:
    0 30px 90px rgba(0, 0, 0, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.025);
}

.chat-header {
  display: flex;
  min-height: 82px;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.075);
  padding: 1rem 1.4rem;
  background: rgba(255, 255, 255, 0.018);
}

.chat-header-identity {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.assistant-avatar,
.message-avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
}

.assistant-avatar {
  width: 2.9rem;
  height: 2.9rem;
  border-radius: 0.9rem;
  border: 1px solid rgba(123, 123, 255, 0.2);
  background: rgba(123, 123, 255, 0.11);
  color: var(--color-iris);
  font-size: 1.1rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
}

.chat-header h2 {
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 800;
}

.assistant-status {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.2rem;
  color: var(--color-muted);
  font-size: 0.68rem;
}

.assistant-status-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 9999px;
  background: var(--color-teal);
  box-shadow: 0 0 8px var(--color-teal);
}

.message-counter {
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.025);
  padding: 0.45rem 0.7rem;
  color: var(--color-muted);
  font-size: 0.68rem;
}

.chat-container {
  height: 520px;
  overflow-y: auto;
  scroll-behavior: smooth;
  padding: 1.5rem;
  background:
    radial-gradient(
      circle at 50% 0,
      rgba(123, 123, 255, 0.035),
      transparent 35%
    );
}

.chat-container::-webkit-scrollbar {
  width: 8px;
}

.chat-container::-webkit-scrollbar-track {
  background: transparent;
}

.chat-container::-webkit-scrollbar-thumb {
  border-radius: 10px;
  background: rgba(123, 123, 255, 0.35);
}

.chat-container::-webkit-scrollbar-thumb:hover {
  background: rgba(123, 123, 255, 0.55);
}

.empty-conversation {
  display: flex;
  min-height: 100%;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  padding: 2rem;
  text-align: center;
}

.empty-conversation-visual {
  position: relative;
  display: grid;
  width: 7.5rem;
  height: 7.5rem;
  place-items: center;
}

.empty-ring {
  position: absolute;
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.23);
}

.empty-ring-one {
  inset: 0;
  animation: rotate 14s linear infinite;
}

.empty-ring-one::after {
  position: absolute;
  left: 50%;
  top: -0.25rem;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 9999px;
  background: var(--color-iris);
  box-shadow: 0 0 12px var(--color-iris);
  content: "";
}

.empty-ring-two {
  inset: 1.25rem;
  border-color: rgba(47, 230, 200, 0.2);
  animation: rotate-reverse 9s linear infinite;
}

.empty-conversation-icon {
  display: grid;
  width: 3rem;
  height: 3rem;
  place-items: center;
  border-radius: 0.9rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      var(--color-teal)
    );
  color: #08091a;
  font-size: 1.25rem;
  box-shadow:
    0 18px 40px rgba(123, 123, 255, 0.25),
    0 0 30px rgba(47, 230, 200, 0.1);
}

.empty-label {
  margin-top: 1rem;
  color: var(--color-teal);
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.empty-conversation h3 {
  margin-top: 0.65rem;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.empty-conversation > p:last-of-type {
  max-width: 520px;
  margin-top: 0.7rem;
  color: var(--color-muted);
  font-size: 0.84rem;
  line-height: 1.7;
}

.suggestion-container {
  width: 100%;
  max-width: 620px;
  margin-top: 1.5rem;
}

.suggestion-title {
  color: var(--color-muted);
  font-size: 0.68rem;
}

.suggestion-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.55rem;
  margin-top: 0.7rem;
}

.suggestion-button {
  border-radius: 9999px;
  border: 1px solid rgba(123, 123, 255, 0.16);
  background: rgba(123, 123, 255, 0.055);
  padding: 0.55rem 0.8rem;
  color: #b8b9e6;
  font-size: 0.68rem;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.suggestion-button:hover {
  transform: translateY(-2px);
  border-color: rgba(123, 123, 255, 0.4);
  background: rgba(123, 123, 255, 0.11);
  color: var(--color-text);
}

.conversation-list {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 0.75rem;
}

.message-row-user {
  justify-content: flex-end;
}

.message-row-assistant {
  justify-content: flex-start;
}

.message-avatar {
  width: 2.2rem;
  height: 2.2rem;
  border-radius: 0.7rem;
  font-size: 0.66rem;
  font-weight: 900;
}

.assistant-message-avatar {
  border: 1px solid rgba(123, 123, 255, 0.18);
  background: rgba(123, 123, 255, 0.1);
  color: var(--color-iris);
}

.user-message-avatar {
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      var(--color-teal)
    );
  color: #08091a;
}

.message-bubble {
  max-width: min(78%, 720px);
  border-radius: 1.1rem;
  padding: 1rem 1.1rem;
  box-shadow: 0 14px 35px rgba(0, 0, 0, 0.12);
}

.user-message {
  border-bottom-right-radius: 0.3rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      #6167df
    );
  color: white;
}

.assistant-message {
  border: 1px solid rgba(255, 255, 255, 0.075);
  border-bottom-left-radius: 0.3rem;
  background:
    linear-gradient(
      145deg,
      rgba(27, 30, 65, 0.96),
      rgba(20, 22, 51, 0.92)
    );
  color: var(--color-text);
}

.message-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.65rem;
  font-size: 0.68rem;
  font-weight: 800;
}

.message-role {
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  opacity: 0.55;
  text-transform: uppercase;
}

.message-content {
  white-space: pre-wrap;
  font-size: 0.88rem;
  line-height: 1.7;
}

.sources-container {
  margin-top: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.09);
  padding-top: 0.85rem;
}

.sources-heading {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--color-muted);
  font-size: 0.65rem;
  font-weight: 700;
}

.sources-icon {
  color: var(--color-iris);
}

.sources-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.65rem;
}

.source-button {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 0.45rem;
  border-radius: 0.7rem;
  border: 1px solid rgba(123, 123, 255, 0.25);
  background: rgba(123, 123, 255, 0.08);
  padding: 0.5rem 0.65rem;
  color: #b7b9ff;
  font-size: 0.66rem;
  font-weight: 700;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease;
}

.source-button:hover {
  transform: translateY(-2px);
  border-color: rgba(123, 123, 255, 0.5);
  background: rgba(123, 123, 255, 0.15);
}


.source-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.source-arrow {
  flex-shrink: 0;
  transition: transform 0.2s ease;
}

.source-button:hover .source-arrow {
  transform: translateX(3px);
}

.thinking-message {
  width: min(78%, 440px);
  border: 1px solid rgba(255, 255, 255, 0.075);
  border-radius: 1.1rem;
  border-bottom-left-radius: 0.3rem;
  background: rgba(25, 28, 61, 0.92);
  padding: 0.9rem 1rem;
}

.thinking-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  color: var(--color-text);
  font-size: 0.68rem;
  font-weight: 800;
}

.thinking-status {
  color: var(--color-muted);
  font-size: 0.58rem;
  font-weight: 600;
}

.thinking-content {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: 0.7rem;
  color: var(--color-muted);
  font-size: 0.8rem;
}

.typing-dots {
  display: inline-flex;
  gap: 0.25rem;
}

.typing-dots span {
  width: 0.35rem;
  height: 0.35rem;
  border-radius: 9999px;
  background: var(--color-iris);
  animation: typing 1.2s infinite ease-in-out;
}

.typing-dots span:nth-child(2) {
  animation-delay: 0.15s;
}

.typing-dots span:nth-child(3) {
  animation-delay: 0.3s;
}

.error-message {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
  margin: 1rem 1.4rem 0;
  border-radius: 0.85rem;
  border: 1px solid rgba(239, 68, 68, 0.35);
  background: rgba(239, 68, 68, 0.09);
  padding: 0.85rem 1rem;
  color: #fda4af;
}

.error-icon {
  display: grid;
  width: 1.8rem;
  height: 1.8rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 9999px;
  background: rgba(239, 68, 68, 0.15);
  font-weight: 900;
}

.error-message strong {
  display: block;
  font-size: 0.8rem;
}

.error-message p {
  margin-top: 0.2rem;
  color: #fca5a5;
  font-size: 0.72rem;
}

.question-area {
  display: flex;
  align-items: stretch;
  gap: 0.85rem;
  border-top: 1px solid rgba(255, 255, 255, 0.075);
  padding: 1.25rem 1.4rem 1rem;
  background: rgba(255, 255, 255, 0.015);
}

.question-box {
  flex: 1;
  overflow: hidden;
  border-radius: 1rem;
  border: 1px solid rgba(255, 255, 255, 0.105);
  background: rgba(8, 9, 26, 0.48);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.question-box:focus-within {
  border-color: rgba(123, 123, 255, 0.55);
  box-shadow:
    0 0 0 3px rgba(123, 123, 255, 0.08),
    0 15px 40px rgba(0, 0, 0, 0.13);
}

.question-input {
  display: block;
  width: 100%;
  min-height: 92px;
  resize: none;
  border: 0;
  background: transparent;
  padding: 1rem 1rem 0.6rem;
  color: var(--color-text);
  font-family: var(--font-sans);
  font-size: 0.88rem;
  line-height: 1.55;
  outline: none;
}

.question-input::placeholder {
  color: rgba(169, 171, 205, 0.55);
}

.question-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-top: 1px solid rgba(255, 255, 255, 0.055);
  padding: 0.55rem 0.85rem;
}

.keyboard-hint {
  color: var(--color-muted);
  font-size: 0.6rem;
}

.keyboard-hint kbd {
  border-radius: 0.3rem;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  padding: 0.15rem 0.3rem;
  color: #c4c5df;
  font-family: var(--font-mono);
  font-size: 0.55rem;
}

.keyboard-separator {
  margin: 0 0.3rem;
  opacity: 0.45;
}

.character-status {
  flex-shrink: 0;
  color: rgba(169, 171, 205, 0.45);
  font-size: 0.58rem;
}

.character-status-active {
  color: var(--color-teal);
}

.send-button {
  width: 116px;
  flex-shrink: 0;
  align-self: flex-end;
  border-radius: 0.85rem;
  background:
    linear-gradient(
      135deg,
      var(--color-iris),
      #69dcef
    );
  padding: 0.6rem;
  color: #08091a;
  font-family: var(--font-display);
  font-size: 0.85rem;
  font-weight: 800;
  box-shadow:
    0 12px 28px rgba(123, 123, 255, 0.22),
    0 0 22px rgba(105, 220, 239, 0.07);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    opacity 0.2s ease;
}

.send-button:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow:
    0 25px 50px rgba(123, 123, 255, 0.35),
    0 0 35px rgba(105, 220, 239, 0.13);
}

.send-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
  box-shadow: none;
}

.send-button-content {
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.7rem;
}

.send-icon {
  display: grid;
  width: 1.5rem;
  height: 1.5rem;
  place-items: center;
  border-radius: 0.5rem;
  background: rgba(8, 9, 26, 0.12);
  font-size: 0.9rem;
}

.send-button-content > span:last-child {
  text-align: left;
  line-height: 1.05;
}

.send-button small {
  display: block;
  margin-bottom: 0.28rem;
  font-size: 0.56rem;
  font-weight: 700;
  opacity: 0.63;
}

.send-loading {
  width: 1.4rem;
  height: 1.4rem;
  border: 2px solid rgba(8, 9, 26, 0.25);
  border-top-color: #08091a;
  border-radius: 9999px;
  animation: rotate 0.8s linear infinite;
}

.privacy-message {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0 1.4rem 1.15rem;
  color: rgba(169, 171, 205, 0.55);
  font-size: 0.6rem;
  text-align: center;
}

.privacy-message span {
  color: var(--color-iris);
}

button {
  transition: all 0.2s ease;
}

@keyframes rotate {
  to {
    transform: rotate(360deg);
  }
}

@keyframes rotate-reverse {
  to {
    transform: rotate(-360deg);
  }
}

@keyframes typing {
  0%,
  60%,
  100% {
    transform: translateY(0);
    opacity: 0.35;
  }

  30% {
    transform: translateY(-4px);
    opacity: 1;
  }
}

@media (max-width: 820px) {
  .hero-panel {
    min-height: auto;
    align-items: flex-start;
    flex-direction: column;
    padding: 2rem;
  }

  .ai-orbit {
    position: absolute;
    right: -2rem;
    top: -2rem;
    width: 8rem;
    height: 8rem;
    opacity: 0.45;
  }

  .hero-content {
    z-index: 3;
  }

  .question-area {
    flex-direction: column;
  }

  .send-button {
    width: 100%;
    min-height: 58px;
  }

  .message-bubble {
    max-width: 86%;
  }
}

@media (max-width: 640px) {
  .top-navigation {
    align-items: stretch;
    flex-direction: column-reverse;
  }

  .back-button {
    align-self: flex-start;
  }

  .project-indicator {
    align-self: flex-end;
  }

  .hero-panel {
    border-radius: 1rem;
    padding: 1.5rem;
  }

  .hero-features {
    align-items: flex-start;
    flex-direction: column;
  }

  .chat-section {
    border-radius: 1rem;
  }

  .chat-header {
    padding: 0.9rem 1rem;
  }

  .message-counter {
    display: none;
  }

  .chat-container {
    height: 480px;
    padding: 1rem;
  }

  .empty-conversation {
    padding: 1rem 0;
  }

  .suggestion-list {
    align-items: stretch;
    flex-direction: column;
  }

  .suggestion-button {
    width: 100%;
  }

  .message-row {
    gap: 0.45rem;
  }

  .message-avatar {
    width: 1.9rem;
    height: 1.9rem;
    font-size: 0.55rem;
  }

  .message-bubble,
  .thinking-message {
    max-width: calc(100% - 2.35rem);
  }

  .sources-list {
    flex-direction: column;
  }

  .source-button {
    width: 100%;
  }

  .question-area {
    padding: 1rem;
  }

  .question-footer {
    align-items: flex-end;
  }

  .keyboard-hint {
    display: none;
  }

  .character-status {
    margin-left: auto;
  }

  .privacy-message {
    padding-right: 1rem;
    padding-left: 1rem;
  }
}
</style>