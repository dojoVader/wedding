<script setup>
import AsoEbi from '../AsoEbi.vue'
import { ACCOUNT } from './account'

const ITEMS = [{ id: 'bm', title: 'Aso ebi with Gele (Hace)', desc: 'For bridesmaids', price: 100000 }]
</script>

<template>
  <AsoEbi form="women" title="Bridesmaid Asoebi" :items="ITEMS" :account="ACCOUNT" />
</template>
