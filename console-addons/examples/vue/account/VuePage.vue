<script setup lang="ts">
import type { ConsolePageProps } from "@radicallyopensecurity/keycloak-console-addons"
import { onMounted, ref } from "vue"

const props = defineProps<{ page: ConsolePageProps }>()
const user = ref("")

onMounted(async () => {
  const response = await props.page.fetch(
    `/realms/${encodeURIComponent(props.page.environment.realm)}/protocol/openid-connect/userinfo`,
  )
  user.value = (await response.json()).preferred_username
})
</script>

<template>
  <section data-testid="vue">
    <h1>{{ page.t("exampleVueTitle") }}</h1>
    <p data-testid="vue-console">{{ page.console }}</p>
    <p data-testid="vue-user">{{ user }}</p>
    <p data-testid="vue-subpath">{{ page.subpath || "(root)" }}</p>
    <button data-testid="vue-next" type="button" @click="page.navigate('detail/42')">
      Next
    </button>
  </section>
</template>
