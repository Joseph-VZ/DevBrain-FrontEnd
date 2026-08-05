<script setup>
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const email = route.query.email || 'tu correo'
</script>

<template>
  <main class="check-email-container">
    <section class="check-email-card">
      <div class="icon">✉️</div>

      <h1>Revisa tu correo</h1>

      <p>
        Enviamos un enlace de verificación a:
      </p>

      <strong>{{ email }}</strong>

      <p>
        Haz clic en el enlace que recibiste para activar tu cuenta.
      </p>

      <button @click="router.push('/login')">
        Ir al inicio de sesión
      </button>
    </section>
  </main>
</template>

<style scoped>
.check-email-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: #08091a;
}

.check-email-card {
  width: 100%;
  max-width: 460px;
  padding: 32px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 16px;
  background: #11132b;
  color: #eaebf5;
  text-align: center;
}

.icon {
  margin-bottom: 16px;
  font-size: 48px;
}

h1 {
  margin-bottom: 16px;
}

p {
  color: #8e92b0;
  line-height: 1.6;
}

strong {
  display: block;
  margin: 12px 0;
  color: #eaebf5;
}

button {
  margin-top: 20px;
  padding: 12px 20px;
  border: 0;
  border-radius: 10px;
  background: #7b7bff;
  color: #08091a;
  font-weight: 700;
  cursor: pointer;
}
</style>