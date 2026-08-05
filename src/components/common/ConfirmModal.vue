<script setup>
defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'Confirmar acción',
  },
  message: {
    type: String,
    default: '',
  },
  confirmText: {
    type: String,
    default: 'Confirmar',
  },
  cancelText: {
    type: String,
    default: 'Cancelar',
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['confirm', 'cancel'])

function closeModal() {
  emit('cancel')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="modal-backdrop"
      @click.self="closeModal"
    >
      <section
        class="modal-card"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <div class="modal-icon">
          !
        </div>

        <h2>{{ title }}</h2>

        <p>{{ message }}</p>

        <div class="modal-actions">
          <button
            class="cancel-btn"
            type="button"
            :disabled="isLoading"
            @click="closeModal"
          >
            {{ cancelText }}
          </button>

          <button
            class="confirm-btn"
            type="button"
            :disabled="isLoading"
            @click="emit('confirm')"
          >
            {{ isLoading ? 'Eliminando...' : confirmText }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(8, 9, 26, 0.78);
  backdrop-filter: blur(8px);
}

.modal-card {
  width: 100%;
  max-width: 440px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: linear-gradient(
    180deg,
    rgba(23, 26, 56, 0.98),
    rgba(8, 9, 26, 0.98)
  );
  padding: 28px;
  color: var(--color-text);
  text-align: center;
  box-shadow: 0 30px 90px rgba(0, 0, 0, 0.45);
}

.modal-icon {
  display: grid;
  width: 52px;
  height: 52px;
  margin: 0 auto 18px;
  place-items: center;
  border-radius: 9999px;
  border: 1px solid rgba(255, 110, 138, 0.35);
  background: rgba(255, 110, 138, 0.12);
  color: var(--color-rose);
  font-size: 1.6rem;
  font-weight: 900;
}

.modal-card h2 {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 800;
}

.modal-card p {
  margin-top: 12px;
  color: var(--color-muted);
  line-height: 1.6;
}

.modal-actions {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 14px;
  margin-top: 28px;
}

.cancel-btn,
.confirm-btn {
  border-radius: 12px;
  padding: 12px 18px;
  font-family: var(--font-display);
  font-weight: 800;
}

.cancel-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--color-muted);
}

.confirm-btn {
  background: var(--color-rose);
  color: #08091a;
}

.cancel-btn:disabled,
.confirm-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>