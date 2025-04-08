# ILS Performance Testing

- k6 Documentation [here](https://grafana.com/docs/k6/latest/)

- Use docker to run k6 by pulling it first
    ```bash
    docker pull grafana/k6
    ```

- Run `k6` on your scripts by specify your script name replaced with `<script_name>.js`
    ```bash
    docker run -it --rm \
        -v ./scripts:/scripts \
        -v ./jsonoutput:/jsonoutput \
        grafana/k6 run \
        --out json=/jsonoutput/result.json \
        /scripts/<script_name>.js
    ```

- Grafana `k6` can push test run metrics in the `OpenTelemetry` (OTEL) metrics format to an `OTEL` metrics collector.
    ```bash
    docker run -it --rm \
        -v ./scripts:/scripts \
        -v ./jsonoutput:/jsonoutput \
        grafana/k6 run \
        --tag test-id=123 \
        -o json=/jsonoutput/result.json \
        -o experimental-opentelemetry \
        /scripts/check_in.js
    ```
