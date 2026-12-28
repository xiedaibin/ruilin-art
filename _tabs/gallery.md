---
title: 我的画廊
icon: fas fa-palette
order: 1
---

{::nomarkdown}
<link rel="stylesheet" href="{{ '/assets/css/art-gallery.css' | relative_url }}">
{% assign static_paths = site.static_files | map: "path" %}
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
{% assign configured_albums = site.data.albums | sort: "order" %}
{% assign configured_titles_str = "||" %}
{% assign active_album_count = 0 %}
{% for alb in configured_albums %}
  {% assign configured_titles_str = configured_titles_str | append: alb.title | append: "||" %}
  {% assign alb_posts = art_posts | where: "album", alb.title %}
  {% if alb_posts.size > 0 %}
    {% assign active_album_count = active_album_count | plus: 1 %}
  {% endif %}
{% endfor %}
{% assign extra_albums_str = "" %}
{% assign ungrouped_count = 0 %}
{% for post in art_posts %}
  {% if post.album and post.album != "" %}
    {% assign token = "||" | append: post.album | append: "||" %}
    {% unless configured_titles_str contains token %}
      {% assign extra_albums_str = extra_albums_str | append: post.album | append: "||" %}
    {% endunless %}
  {% else %}
    {% assign ungrouped_count = ungrouped_count | plus: 1 %}
  {% endif %}
{% endfor %}
{% assign extra_albums = extra_albums_str | split: "||" | uniq %}
{% for ex in extra_albums %}
  {% if ex != "" %}
    {% assign active_album_count = active_album_count | plus: 1 %}
  {% endif %}
{% endfor %}
{% if ungrouped_count > 0 %}
  {% assign active_album_count = active_album_count | plus: 1 %}
{% endif %}
<div id="artStudio" class="art-studio" data-style="studio">
  <div class="art-hero">
    <div class="art-hero-intro">
      <div class="art-hero-badge">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0 0 20c1.6 0 2.5-1.1 2.5-2.2 0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.1.9-2 2-2h2.2A4.5 4.5 0 0 0 22 10.3C22 5.7 17.5 2 12 2z"/>
          <circle cx="7.5" cy="10.5" r="1.1" fill="#e76f51" stroke="none"/>
          <circle cx="11" cy="7.2" r="1.1" fill="#f4c95d" stroke="none"/>
          <circle cx="15.2" cy="7.8" r="1.1" fill="#76b583" stroke="none"/>
        </svg>
        <span>阳光画室 · 个人小美术馆</span>
      </div>
      <div class="art-hero-title">每一幅手绘，都是阳光下慢慢长大的一页故事</div>
      <div class="art-hero-stats">
        <span>已展出 <strong>{{ art_posts.size }}</strong> 幅作品</span>
        <span>·</span>
        <span>收录 <strong>{{ active_album_count }}</strong> 个画本展厅</span>
        <span>·</span>
        <span><strong>{{ tag_count }}</strong> 种画材与主题</span>
        <span>·</span>
        <span>点击画作可全屏细赏原图</span>
      </div>
    </div>
    {% if art_posts.size > 0 %}
    <div class="art-hero-actions">
      <button type="button" id="artSlideshowBtn" class="art-action-btn is-primary">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
        <span>放映画展</span>
      </button>
      <button type="button" id="artRandomBtn" class="art-action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.2 4.6.5-3.4 3.1.9 4.5L12 13l-4 2.3.9-4.5-3.4-3.1 4.6-.5z"/></svg>
        <span>随机赏画</span>
      </button>
      <button type="button" id="artNightBtn" class="art-action-btn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        <span class="art-night-label">夜间射灯</span>
      </button>
    </div>
    {% endif %}
  </div>
  {% if art_posts.size > 0 %}
  <div class="art-album-bar" role="tablist" aria-label="按画画本切换展厅">
    <button type="button" class="art-album-pill is-active" data-album-filter="all" role="tab" aria-selected="true">
      <span class="art-album-pill-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
      </span>
      <span>全部画本</span>
      <span class="art-album-pill-count">{{ art_posts.size }}</span>
    </button>
    {% for alb in configured_albums %}
      {% assign alb_posts = art_posts | where: "album", alb.title %}
      {% if alb_posts.size > 0 %}
      <button type="button" class="art-album-pill" data-album-filter="{{ alb.title | escape }}" role="tab" aria-selected="false">
        {% if alb.cover and alb.cover != "" %}
        {% assign cover_thumb = alb.cover | replace: ".jpg", "-thumb.webp" | replace: ".jpeg", "-thumb.webp" | replace: ".png", "-thumb.webp" %}
        {% if static_paths contains cover_thumb %}
          {% assign cover_display = cover_thumb %}
        {% else %}
          {% assign cover_display = alb.cover %}
        {% endif %}
        <span class="art-album-pill-thumb" style="background-image: url('{{ cover_display | relative_url }}');" aria-hidden="true"></span>
        {% else %}
        <span class="art-album-pill-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </span>
        {% endif %}
        <span>{{ alb.title }}</span>
        <span class="art-album-pill-count">{{ alb_posts.size }}</span>
      </button>
      {% endif %}
    {% endfor %}
    {% for ex in extra_albums %}
      {% if ex != "" %}
        {% assign ex_posts = art_posts | where: "album", ex %}
        <button type="button" class="art-album-pill" data-album-filter="{{ ex | escape }}" role="tab" aria-selected="false">
          <span class="art-album-pill-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z"/></svg>
          </span>
          <span>{{ ex }}</span>
          <span class="art-album-pill-count">{{ ex_posts.size }}</span>
        </button>
      {% endif %}
    {% endfor %}
    {% if ungrouped_count > 0 %}
    <button type="button" class="art-album-pill" data-album-filter="__ungrouped__" role="tab" aria-selected="false">
      <span class="art-album-pill-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.2 4.6.5-3.4 3.1.9 4.5L12 13l-4 2.3.9-4.5-3.4-3.1 4.6-.5z"/></svg>
      </span>
      <span>日常与开馆纪念</span>
      <span class="art-album-pill-count">{{ ungrouped_count }}</span>
    </button>
    {% endif %}
  </div>
  <div class="art-toolbar">
    <div class="art-filter-bar" role="group" aria-label="按标签筛选画作">
      <button type="button" class="art-filter-pill is-active" data-tag="all">全部灵感</button>
      {% for t in raw_tags %}
        {% if t != "" %}
        <button type="button" class="art-filter-pill" data-tag="{{ t | escape }}">#{{ t }}</button>
        {% endif %}
      {% endfor %}
    </div>
    <div class="art-style-switcher" role="group" aria-label="切换布展风格">
      <button type="button" class="art-style-btn is-active" data-style-target="studio" aria-pressed="true">晾画墙</button>
      <button type="button" class="art-style-btn" data-style-target="museum" aria-pressed="false">美术馆</button>
      <button type="button" class="art-style-btn" data-style-target="polaroid" aria-pressed="false">拍立得</button>
      <button type="button" class="art-style-btn" data-style-target="minimal" aria-pressed="false">纯享墙</button>
    </div>
  </div>
  <div id="artAlbumsHost" class="art-albums-host">
    {% for alb in configured_albums %}
      {% assign alb_posts = art_posts | where: "album", alb.title %}
      {% if alb_posts.size > 0 %}
      <section class="art-album-section" data-album="{{ alb.title | escape }}" data-album-theme="{{ alb.id | default: 'default' | escape }}">
        <header class="art-album-header">
          <div class="art-album-header-main">
            {% if alb.cover and alb.cover != "" %}
            {% assign cover_thumb = alb.cover | replace: ".jpg", "-thumb.webp" | replace: ".jpeg", "-thumb.webp" | replace: ".png", "-thumb.webp" %}
            {% assign cover_hd = alb.cover | replace: ".jpg", "-hd.webp" | replace: ".jpeg", "-hd.webp" | replace: ".png", "-hd.webp" %}
            {% if static_paths contains cover_thumb %}
              {% assign cover_display = cover_thumb %}
            {% else %}
              {% assign cover_display = alb.cover %}
            {% endif %}
            {% if static_paths contains cover_hd %}
              {% assign cover_hd_display = cover_hd %}
            {% else %}
              {% assign cover_hd_display = alb.cover %}
            {% endif %}
            <div role="button" tabindex="0" class="art-album-cover-btn" data-cover-src="{{ cover_hd_display | relative_url }}" data-cover-thumb="{{ cover_display | relative_url }}" data-cover-title="{{ alb.title | escape }} · 画本封面" data-cover-meta="{{ alb.subtitle | escape }}" aria-label="放大查看{{ alb.title | escape }}封面">
              <img class="art-album-cover-img" src="{{ cover_display | relative_url }}" alt="{{ alb.title | escape }}封面" decoding="async">
            </div>
            {% else %}
            <div class="art-album-cover-placeholder" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </div>
            {% endif %}
            <div class="art-album-info">
              <div class="art-album-title-row">
                <h2 class="art-album-title">{{ alb.title }}</h2>
                {% if alb.badge and alb.badge != "" %}
                <span class="art-album-badge">{{ alb.badge }}</span>
                {% endif %}
                <span class="art-album-count">共 <strong class="art-album-visible-count">{{ alb_posts.size }}</strong> 幅</span>
              </div>
              {% if alb.subtitle and alb.subtitle != "" %}
              <p class="art-album-subtitle">{{ alb.subtitle }}</p>
              {% endif %}
            </div>
          </div>
          <button type="button" class="art-action-btn art-album-play-btn" data-play-album="{{ alb.title | escape }}">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
            <span>放映本册</span>
          </button>
        </header>
        <div class="art-masonry" data-cols="{% if alb_posts.size <= 1 %}1{% elsif alb_posts.size == 2 %}2{% else %}3{% endif %}">
          {% for post in alb_posts %}
            {% assign img_src = post.image.path | default: post.image %}
            {% assign img_thumb = img_src | replace: ".jpg", "-thumb.webp" | replace: ".jpeg", "-thumb.webp" | replace: ".png", "-thumb.webp" %}
            {% assign img_hd = img_src | replace: ".jpg", "-hd.webp" | replace: ".jpeg", "-hd.webp" | replace: ".png", "-hd.webp" %}
            {% if static_paths contains img_thumb %}
              {% assign display_img = img_thumb %}
            {% else %}
              {% assign display_img = img_src %}
            {% endif %}
            {% if static_paths contains img_hd %}
              {% assign hd_img = img_hd %}
            {% else %}
              {% assign hd_img = img_src %}
            {% endif %}
            {% assign img_alt = post.image.alt | default: post.title %}
            {% assign tag_list = post.tags | join: "|" %}
            <article class="art-item"
              data-album="{{ alb.title | escape }}"
              data-src="{{ hd_img | relative_url }}"
              data-thumb="{{ display_img | relative_url }}"
              data-title="{{ post.title | escape }}"
              data-date="{{ post.date | date: '%Y-%m-%d' }}"
              data-tags="{{ tag_list | escape }}"
              data-url="{{ post.url | relative_url }}">
              <div class="art-spotlight" aria-hidden="true"></div>
              <div class="art-clip" aria-hidden="true"></div>
              <div class="art-tape" aria-hidden="true"></div>
              <div class="art-frame">
                <div class="art-glare" aria-hidden="true"></div>
                <div class="art-mat">
                  <img class="art-img" src="{{ display_img | relative_url }}" alt="{{ img_alt | escape }}" decoding="async">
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
      </section>
      {% endif %}
    {% endfor %}
    {% for ex in extra_albums %}
      {% if ex != "" %}
        {% assign ex_posts = art_posts | where: "album", ex %}
        <section class="art-album-section" data-album="{{ ex | escape }}" data-album-theme="default">
          <header class="art-album-header">
            <div class="art-album-header-main">
              <div class="art-album-cover-placeholder" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 0 0 0 20c1.6 0 2.5-1.1 2.5-2.2 0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.1.9-2 2-2h2.2A4.5 4.5 0 0 0 22 10.3C22 5.7 17.5 2 12 2z"/></svg>
              </div>
              <div class="art-album-info">
                <div class="art-album-title-row">
                  <h2 class="art-album-title">{{ ex }}</h2>
                  <span class="art-album-count">共 <strong class="art-album-visible-count">{{ ex_posts.size }}</strong> 幅</span>
                </div>
              </div>
            </div>
            <button type="button" class="art-action-btn art-album-play-btn" data-play-album="{{ ex | escape }}">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
              <span>放映本册</span>
            </button>
          </header>
          <div class="art-masonry" data-cols="{% if ex_posts.size <= 1 %}1{% elsif ex_posts.size == 2 %}2{% else %}3{% endif %}">
            {% for post in ex_posts %}
              {% assign img_src = post.image.path | default: post.image %}
              {% assign img_thumb = img_src | replace: ".jpg", "-thumb.webp" | replace: ".jpeg", "-thumb.webp" | replace: ".png", "-thumb.webp" %}
              {% assign img_hd = img_src | replace: ".jpg", "-hd.webp" | replace: ".jpeg", "-hd.webp" | replace: ".png", "-hd.webp" %}
              {% if static_paths contains img_thumb %}
                {% assign display_img = img_thumb %}
              {% else %}
                {% assign display_img = img_src %}
              {% endif %}
              {% if static_paths contains img_hd %}
                {% assign hd_img = img_hd %}
              {% else %}
                {% assign hd_img = img_src %}
              {% endif %}
              {% assign img_alt = post.image.alt | default: post.title %}
              {% assign tag_list = post.tags | join: "|" %}
              <article class="art-item"
                data-album="{{ ex | escape }}"
                data-src="{{ hd_img | relative_url }}"
                data-thumb="{{ display_img | relative_url }}"
                data-title="{{ post.title | escape }}"
                data-date="{{ post.date | date: '%Y-%m-%d' }}"
                data-tags="{{ tag_list | escape }}"
                data-url="{{ post.url | relative_url }}">
                <div class="art-spotlight" aria-hidden="true"></div>
                <div class="art-clip" aria-hidden="true"></div>
                <div class="art-tape" aria-hidden="true"></div>
                <div class="art-frame">
                  <div class="art-glare" aria-hidden="true"></div>
                  <div class="art-mat">
                    <img class="art-img" src="{{ display_img | relative_url }}" alt="{{ img_alt | escape }}" decoding="async">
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
        </section>
      {% endif %}
    {% endfor %}
    {% if ungrouped_count > 0 %}
    <section class="art-album-section" data-album="__ungrouped__" data-album-theme="memorial">
      <header class="art-album-header">
        <div class="art-album-header-main">
          <div class="art-album-cover-placeholder" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.2 4.6.5-3.4 3.1.9 4.5L12 13l-4 2.3.9-4.5-3.4-3.1 4.6-.5z"/></svg>
          </div>
          <div class="art-album-info">
            <div class="art-album-title-row">
              <h2 class="art-album-title">日常与开馆纪念</h2>
              <span class="art-album-badge">特别纪念</span>
              <span class="art-album-count">共 <strong class="art-album-visible-count">{{ ungrouped_count }}</strong> 幅</span>
            </div>
            <p class="art-album-subtitle">小画馆开馆留念与未归入画本的随手涂鸦</p>
          </div>
        </div>
        <button type="button" class="art-action-btn art-album-play-btn" data-play-album="__ungrouped__">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          <span>放映本册</span>
        </button>
      </header>
      <div class="art-masonry" data-cols="{% if ungrouped_count <= 1 %}1{% elsif ungrouped_count == 2 %}2{% else %}3{% endif %}">
        {% for post in art_posts %}
          {% unless post.album and post.album != "" %}
            {% assign img_src = post.image.path | default: post.image %}
            {% assign img_thumb = img_src | replace: ".jpg", "-thumb.webp" | replace: ".jpeg", "-thumb.webp" | replace: ".png", "-thumb.webp" %}
            {% assign img_hd = img_src | replace: ".jpg", "-hd.webp" | replace: ".jpeg", "-hd.webp" | replace: ".png", "-hd.webp" %}
            {% if static_paths contains img_thumb %}
              {% assign display_img = img_thumb %}
            {% else %}
              {% assign display_img = img_src %}
            {% endif %}
            {% if static_paths contains img_hd %}
              {% assign hd_img = img_hd %}
            {% else %}
              {% assign hd_img = img_src %}
            {% endif %}
            {% assign img_alt = post.image.alt | default: post.title %}
            {% assign tag_list = post.tags | join: "|" %}
            <article class="art-item"
              data-album="__ungrouped__"
              data-src="{{ hd_img | relative_url }}"
              data-thumb="{{ display_img | relative_url }}"
              data-title="{{ post.title | escape }}"
              data-date="{{ post.date | date: '%Y-%m-%d' }}"
              data-tags="{{ tag_list | escape }}"
              data-url="{{ post.url | relative_url }}">
              <div class="art-spotlight" aria-hidden="true"></div>
              <div class="art-clip" aria-hidden="true"></div>
              <div class="art-tape" aria-hidden="true"></div>
              <div class="art-frame">
                <div class="art-glare" aria-hidden="true"></div>
                <div class="art-mat">
                  <img class="art-img" src="{{ display_img | relative_url }}" alt="{{ img_alt | escape }}" decoding="async">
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
          {% endunless %}
        {% endfor %}
      </div>
    </section>
    {% endif %}
  </div>
  <div id="artEmptyFilter" class="art-empty-filter">
    当前画本和标签组合下暂时还没有画作哦，换个筛选条件看看吧~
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
    <a id="artLbStoryLink" class="art-lb-btn" href="{{ '/' | relative_url }}">阅读创作故事 →</a>
  </div>
</div>
<script defer src="{{ '/assets/js/art-gallery.js' | relative_url }}"></script>
{:/nomarkdown}
