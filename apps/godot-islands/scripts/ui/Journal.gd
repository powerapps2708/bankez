class_name IslandJournal
extends CanvasLayer

var _open := false
var _panel: ColorRect
var _title: Label
var _lines: VBoxContainer
var _btn: Button


func _ready() -> void:
	layer = 35
	_btn = Button.new()
	_btn.text = "✦"
	_btn.add_theme_font_size_override("font_size", 22)
	_btn.add_theme_color_override("font_color", Color.WHITE)
	_btn.pressed.connect(toggle)
	add_child(_btn)
	_panel = ColorRect.new()
	_panel.color = Color(0.1, 0.12, 0.14, 0.94)
	_panel.visible = false
	add_child(_panel)
	_title = Label.new()
	_title.text = "THE LOST TREASURE"
	_title.add_theme_font_size_override("font_size", 20)
	_title.add_theme_color_override("font_color", Color(1.0, 0.86, 0.52))
	_title.visible = false
	add_child(_title)
	_lines = VBoxContainer.new()
	_lines.visible = false
	add_child(_lines)
	ClueJournal.changed.connect(_refresh)
	_refresh()
	_layout()


func toggle() -> void:
	_open = not _open
	_panel.visible = _open
	_title.visible = _open
	_lines.visible = _open
	if _open:
		_refresh()


func _layout() -> void:
	var vs := get_viewport().get_visible_rect().size
	_btn.size = Vector2(56, 56)
	_btn.position = Vector2(vs.x - 76, 16)
	_panel.size = Vector2(340, 280)
	_panel.position = Vector2(vs.x - 360, 80)
	_title.position = _panel.position + Vector2(18, 14)
	_title.size = Vector2(300, 28)
	_lines.position = _panel.position + Vector2(18, 50)
	_lines.size = Vector2(304, 210)


func _refresh() -> void:
	for c in _lines.get_children():
		c.queue_free()
	for row in ClueJournal.rows():
		var l := Label.new()
		var have := bool(row.get("have", false))
		var mark := "✓" if have else "○"
		var color := Color(0.82, 0.94, 0.78) if have else Color(0.7, 0.74, 0.78, 0.7)
		l.text = "%s  %s" % [mark, row["title"]]
		l.add_theme_font_size_override("font_size", 17)
		l.add_theme_color_override("font_color", color)
		_lines.add_child(l)
		if have and str(row.get("body", "")) != "":
			var b := Label.new()
			b.text = "     %s" % row.get("body", "")
			b.add_theme_font_size_override("font_size", 14)
			b.add_theme_color_override("font_color", Color(0.88, 0.9, 0.92, 0.85))
			_lines.add_child(b)


func _process(_delta: float) -> void:
	_layout()
