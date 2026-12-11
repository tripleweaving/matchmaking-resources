---
title: "Parameter Estimation in Large Dynamic Paired Comparison Experiments"
authors:
  - Mark E. Glickman
year: 1999
venue: "Applied Statistics"
kind: paper
section: matchmaking
url: "http://www.glicko.net/research/glicko.pdf"
doi: "10.1111/1467-9876.00159"
tags:
  - Rating Systems
  - Bayesian
  - 1v1
summary: "Elo with variance. Ratings move fast when uncertain, slower when settled, and uncertainty grows with time"
date: "2026-11-02T09:49:43+01:00"
---

## The idea

Suggests to model each player's strength with a Gaussian with mean and variance, where after each rating period we update both of them from that period's games, and additionally inflate the variance with the passage of time.

## Scope

- 1v1
- win/lose/draw, that's it
- estimates the latent skill, doesn't put people in lobbies
- per-period estimation, not per-game

## How it works

No derivations, only results, yoinked from the paper directly - see equations in the paper

### Prior

$$
\theta \mid \mu, \sigma^2 \sim N(\mu, \sigma^2), \qquad \theta_j \mid \mu_j, \sigma_j^2 \sim N(\mu_j, \sigma_j^2)
$$

Before each rating period, for the player and each opponent $j$ (eqs. 3, 4).

### Outcome model

$$
p(s_{jk} \mid \theta, \theta_j) = \frac{\left(10^{(\theta - \theta_j)/400}\right)^{s_{jk}}}{1 + 10^{(\theta - \theta_j)/400}}
$$

Bradley–Terry, where $s_{jk}$ is the score of the $k$th game against opponent $j$: 1 win, 0.5 tie, 0 loss (eq. 5).

### Update from games

$$
\mu' = \mu + \frac{q}{1/\sigma^2 + 1/\delta^2} \sum_{j=1}^{m} \sum_{k=1}^{n_j} g(\sigma_j^2) \{s_{jk} - E(s \mid \mu, \mu_j, \sigma_j^2)\}
$$

$$
\sigma'^2 = \left( \frac{1}{\sigma^2} + \frac{1}{\delta^2} \right)^{-1}
$$

At the end of the period, against $m$ opponents with $n_j$ games each (eqs. 9, 10). The expected score $E$ is pulled towards 0.5 by $g$ when the opponent is uncertain, and $\delta^2$ is how much the period's games tell us:

$$
E(s \mid \mu, \mu_j, \sigma_j^2) = \frac{1}{1 + 10^{-g(\sigma_j^2)(\mu - \mu_j)/400}}
$$

$$
g(\sigma^2) = \frac{1}{\sqrt{1 + 3q^2\sigma^2/\pi^2}}, \qquad q = \frac{\log 10}{400}
$$

$$
\delta^2 = \left[ q^2 \sum_{j=1}^{m} n_j \, g(\sigma_j^2)^2 \, E(s \mid \mu, \mu_j, \sigma_j^2) \{1 - E(s \mid \mu, \mu_j, \sigma_j^2)\} \right]^{-1}
$$

### Update from time

$$
\theta^{(t_0 + t)} \mid \mu, \sigma^2, \nu^2, t \sim N(\mu, \sigma^2 + \nu^2 t)
$$

After $t$ units of time, where $\nu^2$ is the variance increase per unit time (eq. 7).

### Elo as special case

$$
K = \frac{q}{1/\delta^2 + 1/\sigma^2}
$$

Set $\sigma_j^2 = 0$ for every opponent and eq. 9 becomes Elo's update with this $K$ (eq. 13).

## Intuition

The paper shows that to update the rating we need 2 helpers:

$g(\sigma_j^2)$ - which is a measure of uncertainty about the opponent ($=1$ when we're certain about the rating of the opponent, $\to 0$ when the opponent's variance is huge, so we're not sure)

$1/\delta^2$ - game informativeness, where the $E(1-E)$ has its peak when $E = 0.5$, meaning when an outcome is a coinflip competitive, multiplied by the certainty about the opponent squared $g(\sigma_j^2)^2$ times number of games between them $n_j$.

Therefore, our new variance $\sigma'^2 = (1/\sigma^2 + 1/\delta^2)^{-1}$ goes down, but how much down depends on:

- number of games
- how close the matches were
- opponent uncertainty

As far as the means go, we're adding $\mu' = \mu + \text{step} \times \sum \text{opponent uncertainty} \times \text{Surprise}$

where step depends on the posterior variance $\sigma'^2$, meaning with large variance, we move quicker

## Caveats

- operates on periods, and takes pre-period priors - meaning the info from opponents' other games in that period gets lost
- variance inflation on time is constant for all - how much skill can drift is assumed the same for all
- variance cannot go up, unless it's time-inflated - not even after upsets
- order of games within a period is ignored
- ratings are relative to each other

## Connections

- basically Elo with variance
- followed by [Glicko-2](/papers/glicko-2/) - per-player volatility instead of one $\nu^2$