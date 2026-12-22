import ast
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]


def test_all_python_modules_compile():
    py_files = [
        REPO_ROOT / "streaming" / "stream_generator.py",
        REPO_ROOT / "streaming" / "clickstream_dataflow.py",
        REPO_ROOT / "batch" / "pyspark_rfm_engine.py",
        REPO_ROOT / "dags" / "lakehouse_orchestration.py",
    ]
    for path in py_files:
        source = path.read_text(encoding="utf-8")
        ast.parse(source, filename=str(path))


def test_dag_enforces_silver_before_spark_and_finops_teardown():
    dag_source = (REPO_ROOT / "dags" / "lakehouse_orchestration.py").read_text(encoding="utf-8")
    assert "run_dbt_silver >> [create_cluster, run_dbt_gold]" in dag_source
    assert 'trigger_rule="all_done"' in dag_source
    assert "/Users/" not in dag_source
    assert "ephemeral-spark-{{ ds_nodash }}" in dag_source


def test_dbt_project_has_valid_materialization_spelling():
    dbt_yml = (REPO_ROOT / "retail_lakehouse_dbt" / "dbt_project.yml").read_text(encoding="utf-8")
    assert "incremantal" not in dbt_yml
    assert "+materialized: incremental" in dbt_yml
