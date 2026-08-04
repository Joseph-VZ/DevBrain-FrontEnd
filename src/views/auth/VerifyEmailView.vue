<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '@/services/api'

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const errorMessage = ref('')
const successMessage = ref('')
onMounted(async () => {
  try {
    const token = route.params.token as string

    await api.get(`/auth/verify/${token}`)

    loading.value = false

    successMessage.value =
      'Tu cuenta fue verificada correctamente. Serás redirigido al inicio de sesión.'

    setTimeout(() => {
      router.replace({
        name: 'login',
        query: {
          verified: 'true',
        },
      })
    }, 3000)

  } catch (error: any) {
    loading.value = false

    errorMessage.value =
      error.response?.data?.error ||
      'No fue posible verificar tu cuenta'
  }
})
</script>

<template>
  <main class="verify-container">
    <section class="verify-card">
      <template v-if="loading">
        <h1>Verificando tu cuenta</h1>

        <p>
          Espera un momento mientras activamos tu cuenta.
        </p>
      </template>

      <template v-else-if="successMessage">
            <h1>Cuenta verificada</h1>

            <p>
                {{ successMessage }}
            </p>
            </template>

            <template v-else>
        <h1>No se pudo verificar la cuenta</h1>

        <p class="error-message">
          {{ errorMessage }}
        </p>

        <RouterLink
          class="login-link"
          to="/login"
        >
          Ir al inicio de sesión
        </RouterLink>
      </template>
    </section>
  </main>
</template>

<style scoped>
.verify-container {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
  background: #08091a;
}

.verify-card {
  width: 100%;
  max-width: 460px;
  padding: 32px;
  border: 1px solid rgb(255 255 255 / 10%);
  border-radius: 16px;
  background: #11132b;
  color: #eaebf5;
  text-align: center;
}

.verify-card h1 {
  margin-bottom: 12px;
}

.verify-card p {
  color: #8e92b0;
  line-height: 1.6;
}

.error-message {
  margin-bottom: 24px;
}

.login-link {
  display: inline-block;
  padding: 12px 20px;
  border-radius: 10px;
  background: #7b7bff;
  color: #08091a;
  font-weight: 700;
  text-decoration: none;
}
</style>