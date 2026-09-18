class_name ClueCard
extends CanvasLayer

var _panel: ColorRect
var _title: Label
var _body: Label
var _stamp: Label
var _life := 0.0
var _root: Control


func _ready() -> void:
	layer = 45
	_root = Control.new()
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	_panel = ColorRect.new()
	_panel.color = Color(0.16, 0.12, 0.08, 0.94)
	_root.add_child(_panel)
	_title = Label.new()
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 22)
	_title.add_theme_color_override("font_color", Color(1.0, 0.88, 0.55))
	_root.add_child(_title)
	_body = Label.new()
	_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body.add_theme_font_size_override("font_size", 18)
	_body.add_theme_color_override("font_color", Color.WHITE)
	_root.add_child(_body)
	_stamp = Label.new()
	_stamp.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_stamp.add_theme_font_size_override("font_size", 16)
	_stamp.add_theme_color_override("font_color", Color(0.72, 0.9, 0.7))
	_root.add_child(_stamp)
	visible = false
	ClueJournal.found.connect(show_clue)


func show_clue(_id: String, title: String, body: String) -> void:
	_title.text = title
	_body.text = body
	_stamp.text = "+1  CLUE FOUND"
	visible = true
	_life = 2.6
	_root.modulate.a = 1.0
	Sfx.mystery()
	_place()


func observe(title: String, body: String) -> void:
	_title.text = title
	_body.text = body
	_stamp.text = ""
	visible = true
	_life = 2.2
	_root.modulate.a = 1.0
	_place()


func _place() -> void:
	var vs := get_viewport().get_visible_rect().size
	var w := minf(vs.x * 0.62, 460.0)
	_panel.size = Vector2(w, 132)
	_panel.position = Vector2((vs.x - w) * 0.5, vs.y * 0.28)
	_title.position = _panel.position + Vector2(16, 14)
	_title.size = Vector2(w - 32, 28)
	_body.position = _panel.position + Vector2(16, 46)
	_body.size = Vector2(w - 32, 48)
	_stamp.position = _panel.position + Vector2(16, 98)
	_stamp.size = Vector2(w - 32, 24)


func _process(delta: float) -> void:
	if not visible:
		return
	_place()
	_life -= delta
	if _life <= 0.0:
		_root.modulate.a = move_toward(_root.modulate.a, 0.0, delta * 2.2)
		if _root.modulate.a <= 0.02:
			visible = false
