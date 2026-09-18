class_name IslandTree
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")

var radius := 46.0
var carved := false
var _phase := 0.0

signal used(id: String)


func configure(pos: Vector2, r: float = 46.0, blocker: bool = true, mark: bool = false) -> void:
	position = pos
	radius = r
	carved = mark
	_phase = randf() * TAU
	y_sort_enabled = true
	_build()
	if blocker:
		Draw.blocker(self, Rect2(-12, -8, 24, 18))
	if carved:
		var InteractableScript := load("res://scripts/world/Interactable.gd")
		var area = InteractableScript.new()
		area.setup("tree_symbol", "Inspect", 62.0)
		area.activated.connect(func(id: String) -> void: used.emit(id))
		add_child(area)


func _build() -> void:
	Draw.blob(self, Vector2(4, 12), 20, 8, Color(0.08, 0.1, 0.08, 0.35), -1)
	Draw.box(self, Vector2(-9, -22), Vector2(18, 40), Color(0.36, 0.22, 0.12), 1, Draw.bark())
	Draw.box(self, Vector2(-4, -8), Vector2(6, 18), Color(0.22, 0.36, 0.16, 0.55), 2, Draw.moss())
	var canopy := Node2D.new()
	canopy.name = "Canopy"
	add_child(canopy)
	var shades := [
		Color(0.12, 0.28, 0.16),
		Color(0.18, 0.38, 0.18),
		Color(0.24, 0.46, 0.22),
		Color(0.16, 0.34, 0.18),
		Color(0.32, 0.52, 0.26),
	]
	var offs := [Vector2(0, -42), Vector2(-26, -30), Vector2(28, -28), Vector2(4, -62), Vector2(-8, -48)]
	for i in 5:
		Draw.blob(canopy, offs[i], radius * (0.72 + i * 0.07), radius * 0.58, shades[i], 3 + i)
	if carved:
		Draw.blob(self, Vector2(2, -6), 7, 8, Color(0.18, 0.12, 0.08), 4)
		var l := Label.new()
		l.text = "☾"
		l.position = Vector2(-8, -18)
		l.add_theme_font_size_override("font_size", 16)
		l.add_theme_color_override("font_color", Color(0.82, 0.72, 0.4))
		l.z_index = 5
		add_child(l)


func _process(delta: float) -> void:
	if GameState.quality == "low":
		set_process(false)
		return
	_phase += delta * (0.7 + GameState.storm_intensity)
	var canopy := get_node_or_null("Canopy")
	if canopy:
		canopy.rotation = sin(_phase) * 0.045 * (0.6 + GameState.wind.x)
		canopy.position.x = sin(_phase * 0.8) * 2.4 * GameState.wind.x
