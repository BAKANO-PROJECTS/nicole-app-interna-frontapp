<script setup lang="ts">
import { computed } from 'vue'
import { deliveryGroups, deliveryText, localTime, stages, statusText, summarize, trialMark } from './tracking'
import type { Board } from './types'

const props = defineProps<{ board: Board }>()
const stats = computed(() => summarize(props.board.rows))
const receipts = computed(() => stats.value.totals.delivered + stats.value.totals.read)
const trials = computed(() => stages.map(stage => ({ ...stage, mark: trialMark(props.board, stage.key) })))
const trialTime = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit', month: 'short', timeZone: 'America/Guayaquil'
})
function checkedAt(value?: string) {
  if (!value || !localTime(value)) return ''
  return trialTime.format(new Date(value)) + ' · ' + localTime(value)
}
</script>

<template>
  <section aria-label="Entrega de mensajes" class="dashboard">
    <div class="breakdown">
      <header>
        <h2>Mensajes a clientes</h2>
        <span><strong>{{ receipts }}</strong> con entrega confirmada</span>
      </header>
      <div class="strip" aria-hidden="true">
        <span v-for="(count, key) in stats.totals" :key="key" :class="key" :style="{ flexGrow: count }" />
      </div>
      <table aria-label="Último estado de los avisos de clientes por etapa">
        <thead>
          <tr>
            <th scope="col">Estado</th>
            <th v-for="s in stages" :key="s.key" scope="col">
              <abbr v-if="s.key === 'production'" title="Producción">M1</abbr>
              <span :class="{ long: s.key === 'production' }">{{ s.label }}</span>
            </th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(label, key) in deliveryGroups" :key="key" :class="key">
            <th scope="row"><i aria-hidden="true"></i>{{ label }}</th>
            <td v-for="s in stages" :key="s.key" :class="{ none: !stats.counts[s.key][key] }">
              {{ stats.counts[s.key][key] }}
            </td>
            <td><strong>{{ stats.totals[key] }}</strong></td>
          </tr>
        </tbody>
      </table>
      <p>Último estado por aviso del día. Sin verificar incluye registros manuales, aceptados por el CRM y en cola sin confirmación de WhatsApp.</p>
    </div>
    <div v-if="board.canManage && (board.trials?.length || board.tests?.length)" class="trials">
      <h2>Pruebas internas</h2>
      <ul>
        <li v-for="{key, label, mark} in trials" :key="key">
          <span>{{ label }}</span>
          <div v-if="mark" :class="mark.delivery || mark.state">
            <strong>{{ mark.delivery ? deliveryText[mark.delivery] : statusText[mark.state] }}</strong>
            <small v-if="mark.deliveryAt || mark.at">
              {{ mark.deliveryAt ? 'Actualizado' : 'Registro' }} {{ checkedAt(mark.deliveryAt || mark.at) }}
            </small>
          </div>
          <div v-else>Sin prueba</div>
        </li>
      </ul>
      <p>Las pruebas se muestran aparte de los avisos a clientes.</p>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  margin-top: 14px;
  background: white;
  border-radius: 14px;
  border: 1px solid var(--line);
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.breakdown, .trials { min-width: 0; padding: 14px 12px; }
header { display: flex; flex-wrap: wrap; gap: 3px 12px; align-items: center; justify-content: space-between; }
h2 { font-size: 1rem; margin: 0; }
header span { font-size: .82rem; color: #105c43; }
header strong { font-size: 1rem; }
.sent { --tone: #37659e; }
.delivered { --tone: #147860; }
.read { --tone: #702882; }
.failed, .error { --tone: #b12b2d; }
.unknown { --tone: #79727f; }
.strip {
  display: flex;
  margin: 10px 0;
  border-radius: 3px;
  background: #eeeaf0;
  height: 6px;
  overflow: hidden;
  span { background: var(--tone); }
}
table {
  border-collapse: collapse;
  width: 100%;
  font-size: .77rem;
  text-align: center;
}
th, td { padding: 6px 2px; }
th { font-weight: 500; }
thead { color: var(--sub); font-size: .72rem; }
.long { display: none; }
abbr { text-decoration: none; }
tr { border-bottom: 1px solid #efeaf1; }
th:first-child { text-align: left; }
th:first-child i {
  display: inline-block;
  background: var(--tone);
  width: 7px;
  height: 7px;
  margin-right: 5px;
  border-radius: 50%;
}
td:last-child { background: #faf8fb; }
td.none { color: #746f7d; }
p, small { color: var(--sub); font-size: .77rem; margin: 9px 0 0; }
.trials { border-top: 1px solid var(--line); }
ul { list-style: none; margin: 8px 0; padding: 0; }
li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
  gap: 2px 8px;
  font-size: .83rem;
  border-bottom: 1px solid #efeaf1;
  div { text-align: right; }
  strong { color: var(--tone, var(--sub)); }
  small { display: block; margin: 0; }
}
@media (min-width: 490px) {
  .long { display: inline; }
  abbr { display: none; }
  .breakdown, .trials { padding: 16px 18px; }
  table { font-size: .88rem; }
  thead { font-size: .79rem; }
}
@media (min-width: 920px) {
  .dashboard { flex-direction: row; }
  .breakdown { flex: 1; }
  .trials { border-top: 0; border-left: 1px solid var(--line); flex: 0 0 32%; }
}
</style>
