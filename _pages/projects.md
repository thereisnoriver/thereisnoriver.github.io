---
layout: page
title: projects
permalink: /projects/
description: Things I have built at work, at school, and on my own.
nav: true
nav_order: 2
---

<ul class="project-list">
{% assign sorted = site.projects | sort: "importance" %}
{% for project in sorted %}
  <li>
    <p class="project-period">{{ project.period }}</p>
    <div>
      <h2><a href="{{ project.url | relative_url }}">{{ project.title }}</a></h2>
      <p>{{ project.description }}</p>
      <p class="project-stack">{{ project.stack }}</p>
    </div>
  </li>
{% endfor %}
</ul>
