---
title: 我的画廊
icon: fas fa-palette
order: 1
---

这里收藏着我的手绘作品，点击任意一幅画都可以查看背后的创作小故事。

<style>
.art-gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 1.25rem;
  margin-top: 1.5rem;
}

.art-card {
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--main-border-color, #e5e7eb);
  background: var(--card-bg, #ffffff);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.05);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  text-decoration: none !important;
}

.art-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.1);
}

.art-card-thumb {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  display: block;
  background: #f8f9fa;
}

.art-card-body {
  padding: 0.85rem 1rem 1rem;
}

.art-card-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--heading-color, #2a2a2a);
  margin: 0 0 0.35rem 0;
  line-height: 1.4;
}

.art-card-meta {
  font-size: 0.8rem;
  color: var(--text-muted-color, #757575);
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
}

.art-card-tag {
  background: rgba(255, 166, 158, 0.18);
  color: #b84a45;
  padding: 0.08rem 0.48rem;
  border-radius: 999px;
  font-size: 0.74rem;
}
</style>

{% assign art_posts = site.posts | where_exp: "post", "post.image != nil" %}

{% if art_posts.size > 0 %}
<div class="art-gallery-grid">
  {% for post in art_posts %}
    {% assign img_src = post.image.path | default: post.image %}
    {% assign img_alt = post.image.alt | default: post.title %}
    <a class="art-card" href="{{ post.url | relative_url }}">
      <img class="art-card-thumb" src="{{ img_src | relative_url }}" alt="{{ img_alt | escape }}" loading="lazy">
      <div class="art-card-body">
        <div class="art-card-title">{{ post.title }}</div>
        <div class="art-card-meta">
          <span>{{ post.date | date: "%Y-%m-%d" }}</span>
          {% for tag in post.tags limit: 2 %}
            <span class="art-card-tag">#{{ tag }}</span>
          {% endfor %}
        </div>
      </div>
    </a>
  {% endfor %}
</div>
{% else %}
> 画廊正在布置中，马上就会挂上第一幅作品啦！
{% endif %}
