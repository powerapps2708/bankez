class_name TitleCard
extends CanvasLayer

var _root: Control
var _done := false


func play() -> void:
	layer = 50
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	var dim := ColorRect.new()
	dim.color = Color(0.04, 0.08, 0.1, 0.42)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)
	var title := Label.new()
	title.text = GameState.intro_title()
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 42)
	title.add_theme_color_override("font_color", Color.WHITE)
	title.add_theme_color_override("font_shadow_color", Color(0.04, 0.08, 0.1, 0.8))
	_root.add_child(title)
	var sub := Label.new()
	sub.text = GameState.island_name().to_upper()
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 22)
	sub.add_theme_color_override("font_color", Color(1.0, 0.86, 0.52))
	_root.add_child(sub)
	var line := Label.new()
	line.text = GameState.intro_line()
	line.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	line.add_theme_font_size_override("font_size", 20)
	line.add_theme_color_override("font_color", Color(0.94, 0.96, 0.98))
	_root.add_child(line)
	_place()
	_root.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(_root, "modulate:a", 1.0, 0.55)
	tw.tween_interval(1.8)
	tw.tween_property(_root, "modulate:a", 0.0, 0.7)
	await tw.finished
	_done = true
	queue_free()


func _place() -> void:
	var vs := get_viewport().get_visible_rect().size
	_root.get_child(1).position = Vector2(0, vs.y * 0.28)
	_root.get_child(1).size = Vector2(vs.x, 52)
	_root.get_child(2).position = Vector2(0, vs.y * 0.28 + 52)
	_root.get_child(2).size = Vector2(vs.x, 36)
	_root.get_child(3).position = Vector2(vs.x * 0.15, vs.y * 0.28 + 100)
	_root.get_child(3).size = Vector2(vs.x * 0.7, 70)
