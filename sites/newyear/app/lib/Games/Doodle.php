<?php

namespace NY\Games;

use NY\Oops;

/** «Каляки-маляки»: каждый рисует своё задание, остальные придумывают рисунку обманные названия. */
final class Doodle extends Bluff
{
    public function start(): void
    {
        $order = $this->g['order'];
        $this->g['task'] = array_combine($order, $this->pick('draw', count($order)));
        $this->g['pics'] = $this->g['queue'] = [];
        $this->g['rounds'] = count($order);
        $this->phase('draw', 100, true);
    }

    protected function next(): void
    {
        // Художник вышел или ничего не нарисовал — пропускаем.
        while ($this->g['queue'] && !in_array($this->g['queue'][0], $this->active(), true)) {
            array_shift($this->g['queue']);
        }
        if (!$this->g['queue']) {
            $this->finish();
            return;
        }
        $this->g['author'] = array_shift($this->g['queue']);
        $this->g['q'][$this->g['round']] = ['d' => array_values(array_diff($this->pick('draw', 6), [$this->g['task'][$this->g['author']]]))];
        parent::next();
        $this->g['rounds'] = $this->g['round'] + count($this->g['queue']);
        $this->phase('write', 55, true);
    }

    protected function truth(): string
    {
        return $this->g['task'][$this->g['author']];
    }

    protected function author(): ?string
    {
        return $this->g['author'] ?? null;
    }

    public function need(): array
    {
        return $this->g['phase'] === 'draw' ? $this->active() : parent::need();
    }

    public function left(string $id): void
    {
        if ($id === $this->author() && in_array($this->g['phase'], ['write', 'vote'], true)) {
            $this->g['queue'] ? $this->next() : $this->finish();
            return;
        }
        parent::left($id);
    }

    public function act(string $id, array $d): void
    {
        if ($this->g['phase'] !== 'draw') {
            parent::act($id, $d);
            return;
        }
        $this->must($id);
        if (empty($d['pic'])) {
            throw new Oops('Нарисуйте хотя бы одну линию.');
        }
        $this->g['pics'][$id] = $d['pic'];
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'draw') {
            $this->g['queue'] = array_values(array_intersect($this->g['order'], array_keys($this->g['pics'])));
            $this->next();
            return;
        }
        if ($this->g['phase'] === 'reveal') {
            $this->g['queue'] ? $this->next() : $this->finish();
            return;
        }
        parent::advance();
    }

    protected function question(): array
    {
        return ['pic' => $this->g['pics'][$this->g['author']] ?? null, 'author' => $this->g['author'] ?? null];
    }

    public function view(?string $id): array
    {
        if ($this->g['phase'] === 'draw') {
            return ['task' => $id === null ? null : $this->g['task'][$id] ?? null];
        }
        return parent::view($id);
    }
}
