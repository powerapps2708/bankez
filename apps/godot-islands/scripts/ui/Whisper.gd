class_name IslandWhisper
extends CanvasLayer

var _label: Label
var _life := 0.0


func _ready() -> void:
	layer = 25
	_label = Label.new()
	_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_label.add_theme_font_size_override("font_size", 22)
	_label.add_theme_color_override("font_color", Color.WHITE)
	_label.add_theme_color_override("font_shadow_color", Color(0.02, 0.03, 0.04, 0.85))
	_label.add_theme_constant_override("shadow_offset_x", 1)
	_label.add_theme_constant_override("shadow_offset_y", 2)
	_label.modulate.a = 0.0
	add_child(_label)
	_place()
	GameState.whisper.connect(say)


func _place() -> void:
	var vs := get_viewport().get_visible_rect().size
	_label.size = Vector2(maxf(vs.x - 80.0, 200.0), 56.0)
	_label.position = Vector2((vs.x - _label.size.x) * 0.5, vs.y - 78.0)


func say(text: String) -> void:
	_label.text = text
	_life = 2.8
	_label.modulate.a = 1.0


func _process(delta: float) -> void:
	_place()
	if _life <= 0.0:
		_label.modulate.a = move_toward(_label.modulate.a, 0.0, delta * 1.6)
		return
	_life -= delta
	_label.modulate.a = 1.0
