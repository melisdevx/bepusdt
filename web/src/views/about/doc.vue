<template>
  <div class="doc-container">
    <!-- 作者声明 -->
    <div class="notice-card">
      <div class="notice-title">
        <span>❗️</span>
        <span>{{ $t("dashboard.author") }}</span>
      </div>
      <i18n-t keypath="dashboard.notice" scope="global" tag="p" class="notice-text">
        <template #issue>
          <a href="https://github.com/v03413/BEpusdt/issues" target="_blank" class="notice-link">{{ $t("dashboard.issue") }}</a>
        </template>
      </i18n-t>
    </div>

    <div class="cards-row">
      <!-- 社区交流 -->
      <div class="card">
        <div class="card-title">🏝️ {{ $t("dashboard.community") }}</div>
        <div class="divider"></div>
        <ul class="link-list">
          <li>
            <span class="label">{{ $t("dashboard.chat") }}</span>
            <a href="https://t.me/BEpusdtChat" target="_blank" class="link">https://t.me/BEpusdtChat</a>
          </li>
          <li>
            <span class="label">{{ $t("dashboard.channel") }}</span>
            <a href="https://t.me/BEpusdtChannel" target="_blank" class="link">https://t.me/BEpusdtChannel</a>
          </li>
        </ul>
      </div>

      <!-- 项目文档 -->
      <div class="card">
        <div class="card-title">📄 {{ $t("dashboard.docs") }}</div>
        <div class="divider"></div>
        <ul class="link-list">
          <li>
            <span class="label">{{ $t("dashboard.repository") }}</span>
            <a href="https://github.com/v03413/BEpusdt" target="_blank" class="link">https://github.com/v03413/BEpusdt</a>
          </li>
          <li>
            <span class="label">{{ $t("dashboard.api") }}</span>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/api/api.md" target="_blank" class="link"
              >https://github.com/v03413/BEpusdt/blob/main/docs/api/api.md</a
            >
          </li>
          <li>
            <span class="label">{{ $t("dashboard.integrations") }}</span>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/api/other.md" target="_blank" class="link"
              >https://github.com/v03413/BEpusdt/blob/main/docs/api/other.md</a
            >
          </li>
          <li>
            <span class="label">{{ $t("dashboard.methods") }}</span>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/trade-type.md" target="_blank" class="link"
              >https://github.com/v03413/BEpusdt/blob/main/docs/trade-type.md</a
            >
          </li>
        </ul>
      </div>

      <!-- 常见问题 -->
      <div class="card">
        <div class="card-title">❓ {{ $t("dashboard.faq") }}</div>
        <div class="divider"></div>
        <ul class="link-list faq-list">
          <li>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/faq/server.md" target="_blank" class="link"
              >{{ $t("dashboard.server") }} ⚡️</a
            >
          </li>
          <li>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/faq/bandwidth.md" target="_blank" class="link">{{
              $t("dashboard.bandwidth")
            }}</a>
          </li>
          <li>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/faq/login-reset.md" target="_blank" class="link">{{
              $t("dashboard.reset")
            }}</a>
          </li>
          <li>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/faq/telegram-chat-id.md" target="_blank" class="link">{{
              $t("dashboard.chatId")
            }}</a>
          </li>
          <li>
            <a href="https://github.com/v03413/BEpusdt/blob/main/docs/faq/rpc-endpoint.md" target="_blank" class="link"
              >{{ $t("dashboard.rpc") }} ‼️</a
            >
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.doc-container {
  min-height: 0;
  overflow-y: auto;
  padding: clamp(12px, 3vw, 20px);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 作者声明 */
.notice-card {
  background: rgba(var(--warning-1), 0.3);
  border: 1px solid rgb(var(--warning-5));
  border-radius: 6px;
  padding: 16px 20px;
}

.notice-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  font-weight: 600;
  color: rgb(var(--warning-7));
  margin-bottom: 10px;
}

.notice-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: $color-text-1;
  word-break: break-word;
}

.notice-link {
  color: rgb(var(--warning-7));
  text-decoration: underline;

  &:hover {
    color: rgb(var(--warning-9));
  }
}

/* 两列布局 */
.cards-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

/* 卡片 */
.card {
  min-width: 0;
  background: $color-bg-2;
  border: 1px solid $color-border-2;
  border-radius: 6px;
  padding: 20px;
  box-shadow: $shadow2-center;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: $color-text-1;
}

.divider {
  height: 1px;
  background-color: $color-border-2;
  margin: 12px 0;
}

/* 链接列表 */
.link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;

  li {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
}

.label {
  font-size: 12px;
  font-weight: 500;
  color: $color-text-3;
}

.link {
  font-size: 13px;
  color: $color-link;
  text-decoration: none;
  overflow-wrap: anywhere;

  &:hover {
    color: rgb(var(--link-5));
  }
}

.faq-list {
  li {
    flex-direction: row;
    align-items: center;
    gap: 8px;

    &::before {
      content: "·";
      color: $color-text-3;
      font-size: 18px;
      line-height: 1;
      flex-shrink: 0;
    }
  }
}
</style>
