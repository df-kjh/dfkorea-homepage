<script setup lang="ts">
import { ArrowDown, ArrowUpRight, Building, Building2, CarFront, Calculator } from 'lucide-vue-next'
import { spaces, type Space } from './experience'

defineProps<{ space: Space }>()
defineEmits<{ room: [space: Space] }>()
const rooms = {
  parking: {
    label: '지하주차장',
    icon: CarFront,
    copy: ['차량이 다가오면 앞쪽 조명이 함께 밝아지고,', '지나간 구역은 다시 은은해집니다.'],
  },
  building: {
    label: '빌딩',
    icon: Building2,
    copy: ['퇴근 후에도 사람이 오가는 복도는 밝게,', '비어 있는 구역은 낮은 밝기로 유지합니다.'],
  },
  apartment: {
    label: '아파트',
    icon: Building,
    copy: ['엘리베이터에서 집 앞까지, 주민의 발걸음에 맞춰', '복도 조명이 구역별로 밝아집니다.'],
  },
}
</script>
<template>
  <section id="top" data-page-hero class="hero" aria-label="공간별 조명 솔루션">
    <div class="photography" aria-hidden="true">
      <img
        v-for="key in spaces"
        :key="key"
        :data-scene="key"
        :src="'/experience/' + key + '.webp'"
        :class="{ active: space === key }"
        :fetchpriority="key === space ? 'high' : 'low'"
        alt=""
      />
    </div>
    <div class="intro wrap">
      <div id="story" aria-live="polite">
        <div :key="space">
          <h1>{{ rooms[space].label }}<br />조명 솔루션<span>.</span></h1>
          <p>{{ rooms[space].copy[0] }} <br />{{ rooms[space].copy[1] }}</p>
        </div>
      </div>
      <div class="actions">
        <a class="btn white" href="#demo"
          >그룹디밍 체험하기<ArrowDown :size="20" aria-hidden="true"
        /></a>
        <a class="textlink" href="#calculator"
          ><Calculator :size="20" aria-hidden="true" />절감액 계산하기</a
        >
      </div>
    </div>
    <div class="wrap scenery">
      <span class="credit">AI 공간 연출</span>
      <div class="choices" role="group" aria-label="설치 공간 선택">
        <button
          v-for="key in spaces"
          :key="key"
          type="button"
          :data-space="key"
          :aria-pressed="key === space"
          @click="$emit('room', key)"
        >
          <component :is="rooms[key].icon" :size="20" aria-hidden="true" /><span>{{
            rooms[key].label
          }}</span
          ><ArrowUpRight :size="20" aria-hidden="true" />
        </button>
      </div>
    </div>
  </section>
</template>
<style scoped>
.hero svg {
  width: 1em;
  height: 1em;
}
.hero {
  padding-top: var(--df-header-height);
}
.actions,
.textlink {
  display: flex;
  align-items: center;
}
.textlink:hover {
  color: #a6caff;
}
.hero {
  display: flex;
  flex-direction: column;
  position: relative;
  isolation: isolate;
  background: #101724;
  color: white;
  min-height: max(660px, 100svh);
  overflow: hidden;
}
.photography,
.photography img,
.photography:after {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.photography img {
  object-fit: cover;
  object-position: 60% 50%;
  opacity: 0;
  transition:
    opacity 0.68s,
    transform 1.1s cubic-bezier(0.23, 1, 0.32, 1);
  transform: scale(1.04);
}
.photography img.active {
  opacity: 1;
  transform: scale(1);
}
.photography:after {
  content: '';
  background:
    linear-gradient(90deg, rgba(3, 10, 21, 0.74), rgba(5, 12, 26, 0.47) 32%, transparent 69%),
    linear-gradient(
      180deg,
      rgba(2, 8, 18, 0.52),
      transparent 24%,
      transparent 65%,
      rgba(2, 9, 21, 0.88)
    );
}
.intro {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-block: 54px 70px;
}
#story > div {
  animation: enter 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes enter {
  from {
    opacity: 0.35;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
h1 {
  font-size: clamp(68px, min(6.7vw, 10.7svh), 96px);
  line-height: 1.1;
  letter-spacing: -0.04em;
  font-weight: 740;
}
h1 span {
  color: #568bff;
}
.intro p {
  font-size: clamp(18px, 1.65vw, 23px);
  line-height: 1.58;
  color: #f1f5ff;
  margin-top: 26px;
  letter-spacing: -0.023em;
  font-weight: 460;
}
.actions {
  gap: 32px;
  margin-top: 38px;
}
.actions .white {
  color: #0c1528;
  background: white;
  border-radius: 40px;
  min-height: 58px;
  gap: 19px;
  font-size: 17px;
}
.actions .white:hover {
  background: #dce9ff;
}
.actions svg {
  font-size: 20px;
}
.textlink {
  text-shadow: 0 1px 6px #020818ab;
  gap: 8px;
  font-size: 17px;
  font-weight: 580;
  padding-block: 14px;
}
.scenery {
  position: relative;
  padding-bottom: clamp(16px, 3.3svh, 44px);
}
.credit {
  position: absolute;
  right: 0;
  bottom: calc(100% + 14px);
  font-size: 12px;
  color: #e3e9f3;
  text-shadow: 0 1px 4px #17253e;
}
.choices {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 22px;
}
.choices button {
  display: flex;
  align-items: center;
  gap: 16px;
  font-weight: 610;
  font-size: clamp(20px, 1.8vw, 26px);
  position: relative;
  padding: clamp(21px, 3.4svh, 36px) 6px;
  color: #e2e5ec;
  border-top: 1px solid #ffffff63;
  transition: color 0.25s;
}
.choices button:before {
  content: '';
  background: #6396ff;
  position: absolute;
  top: -2px;
  height: 3px;
  left: 0;
  right: 0;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.4s;
}
.choices button[aria-pressed='true']:before,
.choices button:hover:before {
  transform: scaleX(1);
}
.choices button[aria-pressed='true'],
.choices button:hover {
  color: white;
}
.choices svg:first-child {
  font-size: 1.42em;
  stroke-width: 1.45;
}
.choices svg:last-child {
  margin-left: auto;
  font-size: 1.04em;
}
.choices [aria-pressed='true'] svg:first-child {
  color: #8eb5ff;
}
@media (max-width: 900px) {
  .hero {
    min-height: max(620px, 100svh);
  }
  .photography img {
    object-position: 70% center;
  }
  .photography img[data-scene='building'] {
    object-position: 82% center;
  }
  .photography:after {
    background:
      linear-gradient(90deg, #040c19a8, transparent 95%),
      linear-gradient(#03091377, transparent 18%, #030c1933 48%, #030a19db);
  }
}
@media (max-width: 660px) {
  .hero {
    min-height: max(570px, 100svh);
  }
  .intro {
    padding: 64px 0 74px;
    justify-content: center;
  }
  h1 {
    font-size: clamp(46px, 13vw, 68px);
    line-height: 1.12;
  }
  .intro p {
    margin-top: 20px;
    font-size: clamp(15px, 4vw, 18px);
    line-height: 1.58;
    text-shadow: 0 1px 6px #040b1c65;
  }
  .photography img {
    object-position: 81% center;
  }
  .photography img[data-scene='apartment'] {
    object-position: 58% center;
  }
  .intro h1 {
    text-shadow: 0 2px 16px #06122452;
  }
  .photography:after {
    background:
      linear-gradient(90deg, #020a196b, transparent),
      linear-gradient(#040a1796, transparent 19%, #030b188e 36%, #030b188a 57%, #050d1ada);
  }
  .actions {
    gap: 18px;
    margin-top: 28px;
  }
  .actions .white,
  .textlink {
    font-size: clamp(13px, 3.6vw, 16px);
    gap: 6px;
  }
  .actions .white {
    min-height: 48px;
    padding: 0 17px;
  }
  .actions svg {
    font-size: 17px;
  }
  .choices {
    gap: 10px;
  }
  .choices button {
    flex-direction: column;
    gap: 9px;
    padding: 18px 0 10px;
    font-size: 16px;
  }
  .choices svg:first-child {
    font-size: 26px;
  }
  .choices svg:last-child {
    display: none;
  }
  .credit {
    font-size: 10px;
  }
}
@media (max-width: 370px) {
  .actions {
    gap: 11px;
  }
  .actions .white {
    padding: 0 12px;
  }
  .textlink svg {
    display: none;
  }
  .intro p br {
    display: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  #story > div,
  .photography img,
  .choices button:before {
    transition: none;
    animation: none;
  }
}
</style>
