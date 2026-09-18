class_name MapView
extends CanvasLayer

signal closed

var _root: Control


func _ready() -> void:
	layer = 48
	visible = false


func show_map() -> void:
	if _root:
		_root.queue_free()
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_root)
	var dim := ColorRect.new()
	dim.color = Color(0.02, 0.03, 0.04, 0.55)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.gui_input.connect(func(ev: InputEvent) -> void:
		if ev is InputEventMouseButton and ev.pressed:
			hide_map()
	)
	_root.add_child(dim)
	var paper := ColorRect.new()
	paper.color = Color(0.78, 0.68, 0.46)
	_root.add_child(paper)
	var vs := get_viewport().get_visible_rect().size
	paper.size = Vector2(minf(vs.x * 0.7, 560), minf(vs.y * 0.72, 420))
	paper.position = (vs - paper.size) * 0.5
	_draw_map(paper)
	var note := Label.new()
	note.text = "Where three trees touch the river."
	note.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	note.add_theme_font_size_override("font_size", 18)
	note.add_theme_color_override("font_color", Color(0.35, 0.12, 0.1))
	note.position = paper.position + Vector2(20, paper.size.y - 48)
	note.size = Vector2(paper.size.x - 40, 36)
	_root.add_child(note)
	visible = true
	Sfx.mystery()


func hide_map() -> void:
	visible = false
	if _root:
		_root.queue_free()
		_root = null
	closed.emit()


func _draw_map(paper: ColorRect) -> void:
	var Draw := preload("res://scripts/core/Gfx.gd")
	var n := Node2D.new()
	n.position = paper.position
	_root.add_child(n)
	var s := paper.size
	Draw.blob(n, Vector2(s.x * 0.62, 40), s.x * 0.08, s.y * 0.42, Color(0.28, 0.46, 0.52, 0.7), 1)
	Draw.blob(n, Vector2(s.x * 0.38, s.y * 0.58), 70, 40, Color(0.42, 0.5, 0.32, 0.7), 1)
	Draw.blob(n, Vector2(s.x * 0.22, s.y * 0.42), 36, 28, Color(0.4, 0.28, 0.18), 2)
	Draw.blob(n, Vector2(s.x * 0.72, s.y * 0.28), 18, 22, Color(0.18, 0.32, 0.16), 2)
	Draw.blob(n, Vector2(s.x * 0.78, s.y * 0.32), 18, 22, Color(0.16, 0.3, 0.14), 2)
	Draw.blob(n, Vector2(s.x * 0.75, s.y * 0.38), 18, 22, Color(0.2, 0.34, 0.16), 2)
	var x1 := ColorRect.new()
	x1.color = Color(0.55, 0.08, 0.08)
	x1.size = Vector2(22, 4)
	x1.position = Vector2(s.x * 0.72, s.y * 0.3)
	x1.rotation = 0.7
	n.add_child(x1)
	var x2 := ColorRect.new()
	x2.color = Color(0.55, 0.08, 0.08)
	x2.size = Vector2(22, 4)
	x2.position = Vector2(s.x * 0.72, s.y * 0.3)
	x2.rotation = -0.7
	n.add_child(x2)
	var seq := Label.new()
	seq.text = "☾   ❀   🐟"
	seq.add_theme_font_size_override("font_size", 26)
	seq.add_theme_color_override("font_color", Color(0.28, 0.14, 0.1))
	seq.position = Vector2(s.x * 0.28, 24)
	seq.size = Vector2(220, 36)
	n.add_child(seq)
