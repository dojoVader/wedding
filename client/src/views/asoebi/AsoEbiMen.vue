<script setup>
import AsoEbi from '../AsoEbi.vue'
import { ACCOUNT } from './account'

const ITEMS = [{ id: 'gm', title: 'Aso ebi + Fila', desc: 'For groomsmen', price: 150000 }]
</script>

<template>
  <AsoEbi form="men" title="Groomsmen Asoebi" :items="ITEMS" :account="ACCOUNT" />
</template>
