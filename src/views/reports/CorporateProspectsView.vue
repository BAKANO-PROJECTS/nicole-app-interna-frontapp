<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import prospects, { type CorporateReply } from '@/services/corporateProspects.service'
import { corporateRevision, corporateSound, toggleCorporateSound } from '@/composables/useNotifications'
import { playCorporateAlert, unlockAlertSound } from '@/utils/alertSound'

const replies = ref<CorporateReply[]>([])
const total = ref(0)
const query = ref('')
const page = ref(1)
const limit = 20
const loading = ref(true)
const failed = ref(false)
const soundError = ref(false)
const expanded = ref('')
const date = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short',
})
let request: AbortController | undefined
let debounce: ReturnType<typeof setTimeout>

async function load(target = 1, silent = false) {
  clearTimeout(debounce)
  request?.abort()
  const next = new AbortController()
  request = next
  if (!silent) loading.value = true
  failed.value = false
  try {
    const result = await prospects.list(target, limit, query.value.trim(), next.signal)
    if (next.signal.aborted) return
    page.value = target
    total.value = result.total
    replies.value = result.items
    if (!silent) expanded.value = ''
  } catch {
    if (!next.signal.aborted) failed.value = true
  } finally {
    if (!next.signal.aborted) loading.value = false
  }
}

function preview() {
  unlockAlertSound()
  soundError.value = !playCorporateAlert()
}

function changeSound() {
  toggleCorporateSound()
  if (corporateSound.value) preview()
  else soundError.value = false
}

watch(query, () => {
  request?.abort()
  clearTimeout(debounce)
  loading.value = true
  debounce = setTimeout(() => load(), 300)
})
watch(corporateRevision, () => {
  if (!loading.value) load(page.value, true)
})
load()
onUnmounted(() => {
  clearTimeout(debounce)
  request?.abort()
})
</script>

<template>
  <main data-hj-suppress>
    <header>
      <div class="mailbox">
        <img src="@/assets/eventos.jpeg" width="72" height="72" alt="Equipo de eventos de Nicole" />
        <div>
          <h1>Prospectos corporativos</h1>
          <p>Última respuesta de cada contacto a eventos@nicole.com.ec</p>
        </div>
      </div>
      <div class="audio">
        <button type="button" :aria-pressed="corporateSound" aria-label="Sonido de respuestas" @click="changeSound">
          <i class="fa-solid" :class="corporateSound ? 'fa-volume-high' : 'fa-volume-xmark'" aria-hidden="true"></i>
          {{ corporateSound ? 'Sonido activo' : 'Sonido apagado' }}
        </button>
        <button v-if="corporateSound" type="button" @click="preview">Probar sonido</button>
      </div>
    </header>
    <p v-if="soundError" role="alert">Permite el audio de este sitio en tu navegador y vuelve a probar.</p>

    <section aria-label="Respuestas recibidas">
      <div class="controls">
        <input v-model="query" type="search" maxlength="100" placeholder="Buscar empresa o correo" aria-label="Buscar empresa o correo" />
        <button type="button" aria-label="Actualizar respuestas" :disabled="loading" @click="load()">
          <i class="fa-solid fa-rotate" aria-hidden="true"></i>
        </button>
      </div>
      <div v-if="loading" role="status" aria-label="Buscando respuestas">
        <div v-for="n in 3" :key="n" class="skeleton"><span></span><span></span></div>
      </div>
      <div v-else-if="failed" class="empty" role="alert">
        <p>No pudimos consultar las respuestas.</p>
        <button type="button" @click="load()">Reintentar</button>
      </div>
      <div v-else-if="!total" class="empty" role="status">
        <i class="fa-regular fa-envelope-open" aria-hidden="true"></i>
        <strong>{{ query.trim() ? 'Sin coincidencias' : 'Aún no hay respuestas' }}</strong>
        <button v-if="query.trim()" type="button" @click="query = ''">Borrar búsqueda</button>
        <p v-else>Las empresas aparecerán aquí cuando respondan al equipo de eventos.</p>
      </div>
      <template v-else>
        <p class="count" role="status">{{ total }} {{ total === 1 ? 'contacto' : 'contactos' }}</p>
        <article v-for="reply in replies" :key="reply._id">
          <button type="button" class="row" :aria-expanded="expanded === reply._id"
            @click="expanded = expanded === reply._id ? '' : reply._id">
            <span class="identity"><strong>{{ reply.company }}</strong>{{ reply.email }}</span>
            <span class="subject">{{ reply.subject || 'Sin asunto' }}</span>
            <time :datetime="reply.receivedAt">{{ date.format(new Date(reply.receivedAt)) }}</time>
            <i class="fa-solid" :class="expanded === reply._id ? 'fa-chevron-up' : 'fa-chevron-down'" aria-hidden="true"></i>
          </button>
          <div v-if="expanded === reply._id" class="detail">
            <p>{{ reply.body }}</p>
            <a :href="'mailto:' + encodeURIComponent(reply.email).replace('%40', '@') + '?subject=' + encodeURIComponent(reply.subject.replace(/[\r\n]/g, ' '))">
              <i class="fa-solid fa-reply" aria-hidden="true"></i> Abrir en correo
            </a>
          </div>
        </article>
        <nav v-if="total > limit" aria-label="Páginas de respuestas">
          <button type="button" :disabled="page === 1" @click="load(page - 1)">Anterior</button>
          {{ page }} de {{ Math.ceil(total / limit) }}
          <button type="button" :disabled="page * limit >= total" @click="load(page + 1)">Siguiente</button>
        </nav>
      </template>
    </section>
  </main>
</template>

<style scoped lang="scss">
main {
  margin: auto;
  max-width: 1140px;
  padding: 24px 16px;
  color: $text-dark;
  font: 1rem/1.5 $font-interface;
  overflow-wrap: anywhere;
}
header, .audio, .controls, nav, button, a, .row, .identity, .empty, .skeleton {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mailbox { display: flex; align-items: center; gap: 16px; }
.mailbox img {
  flex: none;
  border-radius: 50%;
  object-fit: cover;
  object-position: 50% 8%;
}
header, nav { justify-content: space-between; flex-wrap: wrap; gap: 16px; }
h1 { margin: 0; color: $NICOLE-PURPLE; font: 400 clamp(1.75rem, 4vw, 2.5rem)/1.2 $font-principal; }
p { margin: 4px 0; color: $gray-700; }
button, input, a {
  min-height: 44px;
  border: 1px solid $gray-300;
  background: $white;
  padding: 8px 12px;
  border-radius: 10px;
  font: inherit;
  &:focus-visible { outline: 3px solid $NICOLE-PURPLE; outline-offset: 2px; }
}
button, a {
  font-size: .9rem;
  justify-content: center;
  cursor: pointer;
  text-decoration: none;
  font-weight: 600;
  color: $NICOLE-PURPLE;
  &:disabled { opacity: .5; cursor: default; }
  @media (hover: hover) { &:hover:not(:disabled) { background: $NICOLE-CREAM; } }
  &[aria-pressed=true], &[aria-pressed=true]:hover { color: $white; background: $NICOLE-PURPLE; }
}
section { background: $white; border-radius: 16px; border: 1px solid $border-light; margin-top: 20px; }
.controls, nav { padding: 16px; }
.controls button { min-width: 44px; }
input { flex: 1; min-width: 0; }
input::placeholder { color: $gray-700; opacity: 1; }
.empty, .identity, .row, .skeleton { flex-direction: column; }
.empty { padding: 48px 20px; text-align: center; }
.empty i { font-size: 2rem; color: $NICOLE-PURPLE; margin-bottom: 8px; }
.count { padding: 0 16px 8px; font-size: .9rem; }
article, .skeleton { border-top: 1px solid $border-light; }
.row, .skeleton { align-items: flex-start; padding: 16px 40px 16px 16px; }
.row {
  position: relative;
  border: 0;
  width: 100%;
  text-align: left;
  font-weight: 400;
  color: $gray-700;
  &[aria-expanded=true] { background: $NICOLE-CREAM; }
  i { position: absolute; right: 16px; top: 22px; color: $NICOLE-PURPLE; }
}
.identity { align-items: flex-start; gap: 0; }
.identity strong { color: $NICOLE-PURPLE; font-size: 1rem; }
.subject { color: $text-dark; font-weight: 500; }
time { font-size: .82rem; }
.detail { padding: 16px; }
.detail p { color: $text-dark; white-space: pre-wrap; margin-bottom: 16px; }
.detail a { width: fit-content; }
.skeleton span { background: $gray-200; height: 20px; width: 45%; border-radius: 6px; }
.skeleton span + span { width: 70%; }
@media (min-width: 768px) {
  main { padding: 40px 32px; }
  .row { flex-direction: row; align-items: center; gap: 24px; }
  .identity { width: 32%; }
  .subject { flex: 1; }
  .row i { top: calc(50% - 7px); }
  .detail { padding: 24px; }
}
@media (prefers-reduced-motion: no-preference) {
  button, a { transition: background-color .16s; }
  .detail { animation: reveal .16s ease-out; }
  @keyframes reveal { from { opacity: .3; transform: translateY(-3px); } }
}
</style>
