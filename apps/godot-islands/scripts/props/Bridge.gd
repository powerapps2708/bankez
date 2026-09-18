class_name IslandBridge
extends Node2D

const Draw := preload("res://scripts/core/Gfx.gd")


func configure(pos: Vector2) -> void:
	position = pos
	_build()


func _build() -> void:
	Draw.box(self, Vector2(-80, -18), Vector2(160, 44), Color(0.34, 0.22, 0.12), 3, Draw.wood())
	for i in 8:
		Draw.box(self, Vector2(-76 + i * 20, -20), Vector2(14, 48), Color(0.26, 0.16, 0.09), 4, Draw.wood())
	Draw.box(self, Vector2(-82, -22), Vector2(164, 8), Color(0.18, 0.1, 0.06), 5, Draw.wood())
	Draw.box(self, Vector2(-82, 22), Vector2(164, 8), Color(0.18, 0.1, 0.06), 5, Draw.wood())
	# rail posts
	for x in [-78, 70]:
		Draw.box(self, Vector2(x, -36), Vector2(8, 28), Color(0.22, 0.12, 0.08), 6, Draw.wood())
