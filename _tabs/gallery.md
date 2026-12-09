---
title: 我的画廊
icon: fas fa-palette
order: 1
---

{::nomarkdown}
<link rel="stylesheet" href="{{ '/assets/css/art-gallery.css' | relative_url }}">
{% assign art_posts = site.posts | where_exp: "post", "post.image != nil" %}
{% assign all_tags_str = "" %}
{% for post in art_posts %}
  {% for t in post.tags %}
    {% assign all_tags_str = all_tags_str | append: t | append: "||" %}
  {% endfor %}
{% endfor %}
{% assign raw_tags = all_tags_str | split: "||" | uniq %}
{% assign tag_count = 0 %}
{% for t in raw_tags %}
  {% if t != "" %}
    {% assign tag_count = tag_count | plus: 1 %}
  {% endif %}
{% endfor %}
<div id="artStudio" class="art-studio" data-style="museum">
  <div class="art-hero">
    <div class="art-hero-intro">
      <div class="art-hero-badge">✨ 线上个人美术馆</div>
      <div class="art-hero-title">每一幅手绘，都是一个小世界</div>
      <div class="art-hero-stats">
        <span>已展出 <strong>{{ art_posts.size }}</strong> 幅作品</span>
        <span>·</span>
        <span>收录 <strong>{{ tag_count }}</strong> 种画材/主题</span>
        <span>·</span>
        <span>点击画作可全屏欣赏原图</span>
      </div>
    </div>
    {% if art_posts.size > 0 %}
    <div class="art-hero-actions">
      <button type="button" id="artSlideshowBtn" class="art-action-btn is-primary">▶ 放映画展</button>
      <button type="button" id="artRandomBtn" class="art-action-btn">🎲 随机赏画</button>
      <button type="button" id="artNightBtn" class="art-action-btn">🌙 夜间射灯</button>
    </div>
    {% endif %}
  </div>
  {% if art_posts.size > 0 %}
  <div class="art-toolbar">
    <div class="art-filter-bar" role="group" aria-label="按标签筛选画作">
      <button type="button" class="art-filter-pill is-active" data-tag="all">全部作品 ({{ art_posts.size }})</button>
      {% for t in raw_tags %}
        {% if t != "" %}
        <button type="button" class="art-filter-pill" data-tag="{{ t | escape }}">#{{ t }}</button>
        {% endif %}
      {% endfor %}
    </div>
    <div class="art-style-switcher" role="group" aria-label="切换展厅风格">
      <button type="button" class="art-style-btn is-active" data-style-target="museum" aria-pressed="true">🖼️ 美术馆</button>
      <button type="button" class="art-style-btn" data-style-target="polaroid" aria-pressed="false">📷 拍立得</button>
      <button type="button" class="art-style-btn" data-style-target="minimal" aria-pressed="false">✨ 瀑布流</button>
    </div>
  </div>
  <div id="artMasonry" class="art-masonry" data-cols="{% if art_posts.size <= 1 %}1{% elsif art_posts.size == 2 %}2{% else %}3{% endif %}">
    {% for post in art_posts %}
      {% assign img_src = post.image.path | default: post.image %}
      {% assign img_alt = post.image.alt | default: post.title %}
      {% assign tag_list = post.tags | join: "|" %}
      <article class="art-item"
        data-src="{{ img_src | relative_url }}"
        data-title="{{ post.title | escape }}"
        data-date="{{ post.date | date: '%Y-%m-%d' }}"
        data-tags="{{ tag_list | escape }}"
        data-url="{{ post.url | relative_url }}">
        <div class="art-spotlight" aria-hidden="true"></div>
        <div class="art-tape" aria-hidden="true"></div>
        <div class="art-frame">
          <div class="art-glare" aria-hidden="true"></div>
          <div class="art-mat">
            <img class="art-img" src="{{ img_src | relative_url }}" alt="{{ img_alt | escape }}" loading="lazy">
          </div>
          <div class="art-plaque">
            <div class="art-plaque-title">{{ post.title }}</div>
            <div class="art-plaque-meta">
              <span>{{ post.date | date: "%Y-%m-%d" }}</span>
              {% for tag in post.tags limit: 2 %}
                <span class="art-tag-chip">#{{ tag }}</span>
              {% endfor %}
              <a class="art-story-link" href="{{ post.url | relative_url }}">看故事 →</a>
            </div>
          </div>
        </div>
      </article>
    {% endfor %}
  </div>
  <div id="artEmptyFilter" class="art-empty-filter">
    这个标签下暂时还没有画作哦，换个标签看看吧~
  </div>
  {% else %}
  <div class="art-empty-filter is-visible">
    画廊正在布置中，马上就会挂上第一幅手绘作品啦！
  </div>
  {% endif %}
</div>
<div id="artLightbox" class="art-lightbox" aria-hidden="true" role="dialog" aria-label="全屏画展灯箱">
  <div class="art-lb-progress">
    <div id="artLbProgressBar" class="art-lb-progress-bar"></div>
  </div>
  <div class="art-lb-topbar">
    <span id="artLbCounter">1 / 1</span>
    <div class="art-lb-top-actions">
      <button type="button" id="artLbPlayToggle" class="art-lb-btn">▶ 自动放映</button>
      <button type="button" id="artLbClose" class="art-lb-btn" aria-label="关闭灯箱">✕ 关闭</button>
    </div>
  </div>
  <div class="art-lb-stage">
    <button type="button" id="artLbPrev" class="art-lb-nav art-lb-prev" aria-label="上一幅">‹</button>
    <div id="artLbImgHost" class="art-lb-img-host"></div>
    <button type="button" id="artLbNext" class="art-lb-nav art-lb-next" aria-label="下一幅">›</button>
  </div>
  <div class="art-lb-footer">
    <div>
      <div id="artLbTitle" class="art-lb-title"></div>
      <div id="artLbMeta" class="art-lb-meta"></div>
    </div>
    <a id="artLbStoryLink" class="art-lb-btn" href="{{ '/' | relative_url }}">📖 阅读创作故事</a>
  </div>
</div>
<script defer src="{{ '/assets/js/art-gallery.js' | relative_url }}"></script>
{:/nomarkdown}
