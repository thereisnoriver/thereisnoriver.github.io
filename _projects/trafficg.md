---
layout: page
title: TrafficG
description: A concert reservation prototype with a waiting room, transactional seat holds, and simulated payment.
period: "2025"
stack: Java · Spring Boot · React · TypeScript
importance: 2
---

TrafficG is a prototype for the hard part of ticketing: many people asking for the same seat at the same time. It has a first-in, first-out waiting room, transactional seat holds, and simulated payment confirmation.

[View the code on GitHub](https://github.com/thereisnoriver/TrafficG)

## design notes

{% assign notes = site.posts | where_exp: "p", "p.tags contains 'trafficg'" | sort: "date" %}
{% for p in notes %}- [{{ p.title }}]({{ p.url | relative_url }})
{% endfor %}
